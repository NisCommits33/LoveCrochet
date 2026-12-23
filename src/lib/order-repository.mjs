import { createHash, randomBytes } from 'node:crypto';
import { buildInventory } from './catalog.mjs';
import { readPublishedProducts } from './catalog-repository.mjs';
import { buildQuoteSnapshot } from './delivery-quote.mjs';
import { nextOrderStatuses } from './order.mjs';
import { studioPageSize } from './studio-list.mjs';
import { computeMemberDiscount } from './member-discount.mjs';
import { qualifiesForFreeDelivery } from './free-delivery.mjs';
import { shopExtrasAvailable } from './restock-repository.mjs';
import { hasUsedMemberDiscount, memberAccountsAvailable, readDiscountSettings } from './member-discount-repository.mjs';

export async function ordersAvailable(database) {
  const { rows } = await database.query("SELECT to_regclass('public.customer_order') IS NOT NULL AS available");
  return rows[0].available;
}

// The optional street address arrives with migration 012.
export async function orderAddressAvailable(database) {
  const { rows } = await database.query(`SELECT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'customer_order' AND column_name = 'address') AS available`);
  return rows[0].available;
}

async function findExisting(client, key, hash) {
  const { rows: [record] } = await client.query(
    `SELECT reference, request_hash, delivery_fee, COALESCE((to_jsonb(o) ->> 'discount')::integer, 0) AS discount
     FROM public.customer_order o WHERE request_key = $1`, [key],
  );
  if (!record) return null;
  return record.request_hash === hash
    ? { reference: record.reference, discount: record.discount, freeDelivery: record.delivery_fee === 0 }
    : { error: 'This order was already placed. Return to your bag to start a new one.' };
}

// Allocates stock and records the order in one transaction. A repeated request key returns the same order.
export async function placeOrder(client, { requestKey, contact, destination, lines, payment, gift, userId = null }) {
  const hash = createHash('sha256').update(JSON.stringify({ contact, destination, lines, payment, userId, gift })).digest('hex');
  const existing = await findExisting(client, requestKey, hash);
  if (existing) return existing;
  if (gift && !await shopExtrasAvailable(client)) return { error: 'Gift options are not available yet. Untick “This is a gift” to place your order.' };

  await client.query('BEGIN');
  try {
    const snapshot = buildQuoteSnapshot(lines, buildInventory(await readPublishedProducts(client)));
    if (snapshot.error) {
      await client.query('ROLLBACK');
      return snapshot;
    }
    for (const item of snapshot.items) {
      const { rowCount } = await client.query(`
        UPDATE catalog_variant v SET stock = CASE WHEN $4 THEN v.stock ELSE v.stock - $2 END
        FROM catalog_product p
        WHERE v.id = $1 AND v.active AND v.price = $3
          AND p.slug = v.product_slug AND p.status = 'published'
          -- Made-to-order pieces are made after the order, so they use no stock; the product must still be made to order.
          AND CASE WHEN $4 THEN COALESCE((to_jsonb(p) ->> 'made_to_order')::boolean, false) ELSE v.stock >= $2 END
      `, [item.variantId, item.quantity, item.price, item.madeToOrder === true]);
      if (rowCount !== 1) {
        await client.query('ROLLBACK');
        return { error: 'An item just sold out or changed price. Review your bag and try again.' };
      }
    }
    const reference = 'LCO-' + randomBytes(8).toString('hex').toUpperCase();
    const accounts = await memberAccountsAvailable(client);
    let discount = 0;
    if (accounts && userId && !await hasUsedMemberDiscount(client, userId)) {
      discount = computeMemberDiscount(await readDiscountSettings(client), snapshot.subtotal);
    }
    const insert = (amount) => client.query(accounts ? `
      INSERT INTO public.customer_order
        (request_key, request_hash, reference, customer_name, phone, email, district, city, method, payment_method, items, subtotal, user_id, discount)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13, $14)
      ON CONFLICT (request_key) DO NOTHING
      RETURNING reference` : `
      INSERT INTO public.customer_order
        (request_key, request_hash, reference, customer_name, phone, email, district, city, method, payment_method, items, subtotal)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12)
      ON CONFLICT (request_key) DO NOTHING
      RETURNING reference`, [
      requestKey, hash, reference, contact.name, contact.phone, contact.email || null,
      destination.district, destination.city, destination.method, payment, JSON.stringify(snapshot.items), snapshot.subtotal,
      ...(accounts ? [userId, amount] : []),
    ]);
    let rows;
    await client.query('SAVEPOINT order_insert');
    try {
      ({ rows } = await insert(discount));
    } catch (error) {
      // A simultaneous order used the first-order discount; place this one at full price.
      if (error.code !== '23505' || discount === 0) throw error;
      await client.query('ROLLBACK TO SAVEPOINT order_insert');
      discount = 0;
      ({ rows } = await insert(0));
    }
    if (!rows[0]) {
      await client.query('ROLLBACK');
      return await findExisting(client, requestKey, hash);
    }
    if (gift) await client.query('UPDATE public.customer_order SET gift = $2::jsonb WHERE request_key = $1', [requestKey, JSON.stringify(gift)]);
    // Before migration 012 the street address cannot be stored; the district and municipality are still enough to deliver.
    if (destination.address && await orderAddressAvailable(client)) {
      await client.query('UPDATE public.customer_order SET address = $2 WHERE request_key = $1', [requestKey, destination.address]);
    }
    // Orders that reach the free-delivery amount after the discount are recorded with no delivery fee.
    const freeDelivery = qualifiesForFreeDelivery(snapshot.subtotal - discount);
    if (freeDelivery) await client.query('UPDATE public.customer_order SET delivery_fee = 0 WHERE request_key = $1', [requestKey]);
    await client.query('COMMIT');
    return { reference: rows[0].reference, discount, freeDelivery, created: true, items: snapshot.items, subtotal: snapshot.subtotal };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  }
}

export async function listOrders(database, offset = 0, { query = '', status = '', reference = '', limit = studioPageSize + 1 } = {}) {
  const { rows } = await database.query(`
    SELECT reference, customer_name, phone, email, district, city, method, payment_method, status, items,
           subtotal::double precision AS subtotal, delivery_fee, created_at,
           COALESCE((to_jsonb(o) ->> 'discount')::integer, 0) AS discount,
           to_jsonb(o) -> 'gift' AS gift, to_jsonb(o) ->> 'address' AS address
    FROM public.customer_order o
    WHERE ($3 = '' OR strpos(lower(reference), lower($3)) > 0
        OR strpos(lower(customer_name), lower($3)) > 0
        OR strpos(lower(city || ', ' || district), lower($3)) > 0)
      AND ($4 = '' OR status = $4)
      AND ($5 = '' OR reference = $5)
    ORDER BY created_at DESC, reference DESC
    LIMIT $1 OFFSET $2
  `, [limit, offset, query, status, reference]);
  return rows;
}

// Moves several orders to one status. Each keeps its delivery fee; orders that cannot take that step are skipped.
export async function updateOrdersStatus(client, references, status) {
  const { rows } = await client.query(
    'SELECT reference, status, delivery_fee FROM public.customer_order WHERE reference = ANY($1::text[]) ORDER BY created_at', [references],
  );
  const changed = [];
  const skipped = references.filter((reference) => !rows.some((row) => row.reference === reference));
  for (const order of rows) {
    const outcome = nextOrderStatuses[order.status].includes(status)
      ? await updateOrder(client, order.reference, { fee: order.delivery_fee, status })
      : { error: true };
    (outcome.error ? skipped : changed).push(order.reference);
  }
  return { changed, skipped };
}

// Updates the delivery fee and moves the order along. Cancelling returns the stock exactly once.
export async function updateOrder(client, reference, { fee, status }) {
  await client.query('BEGIN');
  try {
    const { rows: [order] } = await client.query(
      'SELECT status, items FROM public.customer_order WHERE reference = $1 FOR UPDATE', [reference],
    );
    if (!order) {
      await client.query('ROLLBACK');
      return { error: 'This order could not be found.' };
    }
    if (status !== order.status && !nextOrderStatuses[order.status].includes(status)) {
      await client.query('ROLLBACK');
      return { error: 'That status change is not allowed.' };
    }
    if (status === 'cancelled' && order.status !== 'cancelled') {
      for (const item of order.items.filter((line) => !line.madeToOrder)) {
        await client.query('UPDATE catalog_variant SET stock = stock + $2 WHERE id = $1', [item.variantId, item.quantity]);
      }
    }
    await client.query(
      'UPDATE public.customer_order SET status = $2, delivery_fee = $3, updated_at = now() WHERE reference = $1',
      [reference, status, fee],
    );
    await client.query('COMMIT');
    return { saved: true };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  }
}
