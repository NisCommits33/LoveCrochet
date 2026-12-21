import { createHash, randomBytes } from 'node:crypto';
import { studioPageSize } from './studio-list.mjs';

export async function customRequestsAvailable(database) {
  const { rows } = await database.query("SELECT to_regclass('public.custom_request') IS NOT NULL AS available");
  return rows[0].available;
}

export async function submitCustomRequest(database, input, product) {
  const { requestKey, contact, category, productSlug, color, measurements, design, photo } = input;
  const digest = createHash('sha256').update(JSON.stringify({ contact, category, productSlug, color, measurements, design, photoType: photo?.type ?? null }));
  if (photo) digest.update(photo.bytes);
  const hash = digest.digest('hex');
  const reference = 'LCC-' + randomBytes(8).toString('hex').toUpperCase();
  const { rows } = await database.query(`
    INSERT INTO public.custom_request
      (request_key, request_hash, reference, product_slug, product_name, category,
       customer_name, phone, email, color, measurements, design, photo_type, photo)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
    ON CONFLICT (request_key) DO NOTHING
    RETURNING reference
  `, [requestKey, hash, reference, product?.slug ?? null, product?.name ?? null, category,
    contact.name, contact.phone, contact.email || null, color, measurements, design, photo?.type ?? null, photo?.bytes ?? null]);
  if (rows.length) return rows[0];
  const { rows: [existing] } = await database.query(
    'SELECT reference, request_hash FROM public.custom_request WHERE request_key = $1', [requestKey],
  );
  return existing?.request_hash === hash
    ? { reference: existing.reference }
    : { error: 'This request was already submitted. Open a new form to make another request.' };
}

export async function listCustomRequests(database, offset, includeQuotes = false) {
  const status = includeQuotes
    ? `CASE WHEN o.accepted_at IS NOT NULL THEN 'accepted'
             WHEN r.quote_revision = 0 THEN 'needs-quote'
             WHEN o.expires_at <= now() THEN 'expired'
             ELSE 'awaiting-acceptance' END`
    : "'needs-quote'";
  const offerJoin = includeQuotes
    ? 'LEFT JOIN public.custom_quote_offer o ON o.request_key = r.request_key AND o.revision = r.quote_revision'
    : '';
  const { rows } = await database.query(`
    SELECT r.reference, r.category, r.product_name, r.created_at, ${status} AS quote_status
    FROM public.custom_request r ${offerJoin}
    ORDER BY r.created_at DESC, r.reference DESC LIMIT $1 OFFSET $2
  `, [studioPageSize + 1, offset]);
  return rows;
}

export async function getCustomRequest(database, reference) {
  const { rows } = await database.query(`
    SELECT reference, category, product_name, customer_name, phone, email, color, measurements, design,
           photo IS NOT NULL AS has_photo, created_at
    FROM public.custom_request WHERE reference = $1
  `, [reference]);
  return rows[0] ?? null;
}

export async function getCustomRequestPhoto(database, reference) {
  const { rows } = await database.query(
    'SELECT photo_type, photo FROM public.custom_request WHERE reference = $1 AND photo IS NOT NULL', [reference],
  );
  return rows[0] ?? null;
}
