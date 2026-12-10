import { createHash } from 'node:crypto';

export const maxProductPhotoSize = 900 * 1024;

export function detectImageType(bytes) {
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'image/png';
  if (bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) return 'image/jpeg';
  if (bytes.length >= 16 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
      && ['VP8 ', 'VP8L', 'VP8X'].includes(bytes.toString('ascii', 12, 16))) return 'image/webp';
  return '';
}

// Reads an optional uploaded product photo. Returns { photo: null } when none was chosen.
export async function readProductPhoto(form) {
  const file = form.get('photoFile');
  if (!file || typeof file === 'string' || file.size === 0) return { photo: null };
  if (file.size > maxProductPhotoSize) return { error: 'Choose a photo of 900 KB or less.' };
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) return { error: 'Choose a JPG, PNG or WebP photo.' };
  return { photo: { type, bytes, version: createHash('sha256').update(bytes).digest('hex').slice(0, 12) } };
}

export function uploadedPhotoUrl(slug, photo) {
  return '/photos/' + slug + '?v=' + photo.version;
}

export async function saveProductPhoto(client, slug, photo) {
  await client.query(`
    INSERT INTO public.product_photo (product_slug, content_type, data) VALUES ($1, $2, $3)
    ON CONFLICT (product_slug) DO UPDATE SET content_type = EXCLUDED.content_type, data = EXCLUDED.data, updated_at = now()
  `, [slug, photo.type, photo.bytes]);
}

export async function readStoredProductPhoto(database, slug) {
  const { rows: [row] } = await database.query(`
    SELECT f.content_type AS type, f.data AS bytes, p.status
    FROM public.product_photo f JOIN public.catalog_product p ON p.slug = f.product_slug
    WHERE f.product_slug = $1
  `, [slug]);
  return row ?? null;
}
