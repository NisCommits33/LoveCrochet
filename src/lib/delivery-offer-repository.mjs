import { createHash, randomBytes } from 'node:crypto';

function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

export async function deliveryOffersAvailable(database) {
  const { rows } = await database.query("SELECT to_regclass('public.delivery_quote_offer') IS NOT NULL AS available");
  return rows[0].available;
}

export async function createDeliveryOffer(database, reference, revision, terms, adminId) {
  const token = randomBytes(32).toString('hex');
  const { rows } = await database.query(`
    WITH changed AS (
      UPDATE public.delivery_quote_request SET quote_revision = quote_revision + 1
      WHERE reference = $1 AND quote_revision = $2 AND accepted_revision IS NULL
        AND subtotal <= 9007199254740991 - $4::bigint
      RETURNING request_key, quote_revision
    )
    INSERT INTO public.delivery_quote_offer
      (request_key, revision, token_hash, fee, method, timeframe, handoff, notes, issued_by)
    SELECT request_key, quote_revision, $3, $4, $5, $6, $7, $8, $9 FROM changed
    RETURNING revision, expires_at
  `, [reference, revision, tokenHash(token), terms.fee, terms.method, terms.timeframe, terms.handoff, terms.notes, adminId]);

  if (!rows.length) return { error: 'This request changed, was accepted, or its total is too large. Reload and review it.' };
  return { token, revision: rows[0].revision, expiresAt: rows[0].expires_at.toISOString() };
}

export async function readDeliveryOffer(database, token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null;
  const { rows } = await database.query(`
    SELECT r.reference, r.city, r.district, r.items, r.subtotal::double precision AS subtotal,
           o.fee, o.method, o.timeframe, o.handoff, o.notes, o.expires_at,
           (r.accepted_revision IS NOT NULL) AS accepted, (o.expires_at <= now()) AS expired
    FROM public.delivery_quote_offer o
    JOIN public.delivery_quote_request r ON r.request_key = o.request_key AND r.quote_revision = o.revision
    WHERE o.token_hash = $1
  `, [tokenHash(token)]);
  return rows[0] ?? null;
}

export async function acceptDeliveryOffer(database, token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return false;
  const { rows } = await database.query(`
    UPDATE public.delivery_quote_request r
    SET accepted_revision = o.revision, accepted_at = COALESCE(r.accepted_at, now())
    FROM public.delivery_quote_offer o
    WHERE o.token_hash = $1 AND r.request_key = o.request_key AND r.quote_revision = o.revision
      AND (r.accepted_revision = o.revision OR (r.accepted_revision IS NULL AND o.expires_at > now()))
    RETURNING r.reference
  `, [tokenHash(token)]);
  return rows.length > 0;
}
