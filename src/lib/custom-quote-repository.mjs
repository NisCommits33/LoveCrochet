import { createHash, randomBytes } from 'node:crypto';

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function validToken(token) {
  return typeof token === 'string' && /^[a-f0-9]{64}$/.test(token);
}

export async function customQuotesAvailable(database) {
  const { rows } = await database.query("SELECT to_regclass('public.custom_quote_offer') IS NOT NULL AS available");
  return rows[0].available;
}

export async function createCustomQuote(database, reference, revision, details, adminId) {
  const token = randomBytes(32).toString('hex');
  const { rows } = await database.query(`
    WITH changed AS (
      UPDATE public.custom_request SET quote_revision = quote_revision + 1
      WHERE reference = $1 AND quote_revision = $2
      RETURNING request_key, quote_revision
    )
    INSERT INTO public.custom_quote_offer
      (request_key, revision, token_hash, price, completion_date, terms, issued_by)
    SELECT request_key, quote_revision, $3, $4, $5, $6, $7 FROM changed
    RETURNING revision
  `, [reference, revision, hashToken(token), details.price, details.completion, details.terms, adminId]);
  return rows.length ? { token, revision: rows[0].revision } : { error: 'This request changed. Reload it before saving another quote.' };
}

export async function listCustomQuotes(database, reference) {
  const { rows } = await database.query(`
    SELECT o.revision, o.price, o.completion_date::text, o.terms, o.issued_at, o.expires_at, o.accepted_at,
           (o.expires_at <= now()) AS expired
    FROM public.custom_quote_offer o JOIN public.custom_request r ON r.request_key = o.request_key
    WHERE r.reference = $1 ORDER BY o.revision DESC
  `, [reference]);
  return rows;
}

export async function readCustomQuote(database, token) {
  if (!validToken(token)) return null;
  const { rows } = await database.query(`
    SELECT r.reference, r.category, r.product_name, o.revision, o.price, o.completion_date::text, o.terms,
           o.expires_at, o.accepted_at, (o.expires_at <= now()) AS expired
    FROM public.custom_quote_offer o
    JOIN public.custom_request r ON r.request_key = o.request_key AND r.quote_revision = o.revision
    WHERE o.token_hash = $1
  `, [hashToken(token)]);
  return rows[0] ?? null;
}

export async function acceptCustomQuote(database, token) {
  if (!validToken(token)) return false;
  const { rows } = await database.query(`
    WITH current_request AS (
      SELECT r.request_key, r.quote_revision FROM public.custom_request r
      JOIN public.custom_quote_offer o ON o.request_key = r.request_key AND o.revision = r.quote_revision
      WHERE o.token_hash = $1
      FOR UPDATE OF r
    )
    UPDATE public.custom_quote_offer o
    SET accepted_at = COALESCE(o.accepted_at, now())
    FROM current_request r
    WHERE o.request_key = r.request_key AND o.revision = r.quote_revision AND o.token_hash = $1
      AND (o.accepted_at IS NOT NULL OR o.expires_at > now())
    RETURNING o.revision
  `, [hashToken(token)]);
  return rows.length > 0;
}
