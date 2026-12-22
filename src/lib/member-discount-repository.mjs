export async function memberAccountsAvailable(database) {
  const { rows } = await database.query("SELECT to_regclass('public.member_discount') IS NOT NULL AS available");
  return rows[0].available;
}

export async function readDiscountSettings(database) {
  const { rows: [row] } = await database.query(
    'SELECT enabled, kind, value, min_subtotal FROM public.member_discount WHERE id',
  );
  return row ?? null;
}

export async function saveDiscountSettings(database, settings, adminId) {
  await database.query(`
    UPDATE public.member_discount
    SET enabled = $1, kind = $2, value = $3, min_subtotal = $4, updated_at = now(), updated_by = $5
    WHERE id
  `, [settings.enabled, settings.kind, settings.value, settings.min_subtotal, adminId]);
}

export async function hasUsedMemberDiscount(database, userId) {
  const { rows } = await database.query(
    "SELECT 1 FROM public.customer_order WHERE user_id = $1 AND discount > 0 AND status <> 'cancelled' LIMIT 1", [userId],
  );
  return rows.length > 0;
}

// Returns one more row than a page holds, so the caller knows whether a next page exists.
export async function listMemberOrders(database, userId, { offset = 0, limit = 21 } = {}) {
  const { rows } = await database.query(`
    SELECT reference, status, subtotal::double precision AS subtotal, discount, delivery_fee, created_at
    FROM public.customer_order WHERE user_id = $1 ORDER BY created_at DESC, reference DESC LIMIT $2 OFFSET $3
  `, [userId, limit, offset]);
  return rows;
}

// One order, only for the account that placed it. Returns null for anyone else's order.
export async function readMemberOrder(database, userId, reference) {
  const { rows: [order] } = await database.query(`
    SELECT reference, status, items, subtotal::double precision AS subtotal, discount, delivery_fee, created_at,
           customer_name, phone, district, city, method, payment_method,
           to_jsonb(o) ->> 'address' AS address, to_jsonb(o) -> 'gift' AS gift
    FROM public.customer_order o WHERE user_id = $1 AND reference = $2
  `, [userId, reference]);
  return order ?? null;
}
