import { createHash, randomBytes } from 'node:crypto';
import { buildInventory } from './catalog.mjs';
import { readPublishedProducts } from './catalog-repository.mjs';
import { buildQuoteSnapshot } from './delivery-quote.mjs';
import { studioPageSize } from './studio-list.mjs';

export const quotePageSize = studioPageSize;

export async function quoteRequestsAvailable(database) {
  const { rows } = await database.query("SELECT to_regclass('public.delivery_quote_request') IS NOT NULL AS available");
  return rows[0].available;
}

async function findExistingRequest(database, key, hash) {
  const { rows: [record] } = await database.query(
    'SELECT reference, request_hash FROM public.delivery_quote_request WHERE request_key = $1', [key],
  );
  if (!record) return null;
  return record.request_hash === hash
    ? { reference: record.reference }
    : { error: 'This request was already used. Return to your bag to start a new request.' };
}

export async function submitQuoteRequest(database, { requestKey, contact, destination, lines }) {
  const hash = createHash('sha256').update(JSON.stringify({ contact, destination, lines })).digest('hex');
  const existing = await findExistingRequest(database, requestKey, hash);
  if (existing) return existing;

  const snapshot = buildQuoteSnapshot(lines, buildInventory(await readPublishedProducts(database)));
  if (snapshot.error) return snapshot;

  const reference = 'LCQ-' + randomBytes(8).toString('hex').toUpperCase();
  const { rows } = await database.query(`
    INSERT INTO public.delivery_quote_request
      (request_key, request_hash, reference, customer_name, phone, email, district, city, method, items, subtotal)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11)
    ON CONFLICT (request_key) DO NOTHING
    RETURNING reference
  `, [
    requestKey, hash, reference, contact.name, contact.phone, contact.email || null,
    destination.district, destination.city, destination.method, JSON.stringify(snapshot.items), snapshot.subtotal,
  ]);

  return rows[0] ?? await findExistingRequest(database, requestKey, hash);
}

export async function listQuoteRequests(database, offset = 0, includeOffers = false, {
  query = '', status = '', reference = '', limit = quotePageSize + 1,
} = {}) {
  const offerColumns = includeOffers
    ? `, r.quote_revision, r.accepted_at, o.fee, o.method AS quoted_method,
         o.timeframe, o.handoff, o.notes, o.expires_at,
         CASE
           WHEN r.accepted_at IS NOT NULL THEN 'accepted'
           WHEN r.quote_revision = 0 THEN 'needs-quote'
           WHEN o.expires_at <= now() THEN 'expired'
           ELSE 'awaiting-acceptance'
         END AS quote_status`
    : ", 'needs-quote' AS quote_status";
  const offerJoin = includeOffers
    ? 'LEFT JOIN public.delivery_quote_offer o ON o.request_key = r.request_key AND o.revision = r.quote_revision'
    : '';
  const { rows } = await database.query(`
    WITH requests AS (
      SELECT r.reference, r.customer_name, r.phone, r.email, r.district, r.city, r.method, r.items,
           r.subtotal::double precision AS subtotal, r.created_at ${offerColumns}
      FROM public.delivery_quote_request r ${offerJoin}
      WHERE ($3 = '' OR strpos(lower(r.reference), lower($3)) > 0
        OR strpos(lower(r.city || ', ' || r.district), lower($3)) > 0
        OR strpos(lower(r.district || ' ' || r.city), lower($3)) > 0)
        AND ($5 = '' OR r.reference = $5)
    )
    SELECT * FROM requests
    WHERE $4 = '' OR quote_status = $4
      OR ($4 = 'attention' AND quote_status IN ('needs-quote', 'expired'))
    ORDER BY created_at DESC, reference DESC
    LIMIT $1 OFFSET $2
  `, [limit, offset, query, status, reference]);
  return rows;
}
