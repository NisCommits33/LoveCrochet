import { randomUUID } from 'node:crypto';
import { detectImageType } from './product-photo.mjs';

export const maxGalleryPhotos = 5;
export const maxGalleryPhotoSize = 600 * 1024;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Extra photos arrive with migration 011.
export async function galleryAvailable(database) {
  const { rows } = await database.query("SELECT to_regclass('public.product_gallery_photo') IS NOT NULL AS available");
  return rows[0].available;
}

export function galleryPhotoUrl(slug, id) {
  return '/photos/' + slug + '/' + id;
}

// Reads the editor's ordered list of extra photos: 'keep:<id>' for a saved one, 'new' for each uploaded file.
// Returns { entries: null } when the form did not include the gallery, so it is left as it is.
export async function readGalleryForm(form) {
  if (form.get('galleryPresent') !== '1') return { entries: null };
  const order = form.getAll('galleryOrder');
  const files = form.getAll('galleryFile').filter((file) => file && typeof file !== 'string' && file.size > 0);
  if (order.length > maxGalleryPhotos) return { error: 'Add up to ' + maxGalleryPhotos + ' extra photos.' };
  if (order.filter((item) => item === 'new').length !== files.length) return { error: 'The extra photos did not upload completely. Try again.' };
  const entries = [];
  let next = 0;
  for (const item of order) {
    if (typeof item === 'string' && item.startsWith('keep:') && uuid.test(item.slice(5))) {
      entries.push({ keep: item.slice(5) });
    } else if (item === 'new') {
      const file = files[next++];
      if (file.size > maxGalleryPhotoSize) return { error: 'Each extra photo must be 600 KB or less.' };
      const bytes = Buffer.from(await file.arrayBuffer());
      const type = detectImageType(bytes);
      if (!type) return { error: 'Extra photos must be JPG, PNG or WebP.' };
      entries.push({ photo: { type, bytes } });
    } else {
      return { error: 'The extra photos could not be read. Reload the page and try again.' };
    }
  }
  return { entries };
}

// Makes the product's extra photos match entries, in order. Run inside the product save's transaction.
export async function saveGallery(client, slug, entries) {
  const keep = entries.filter((entry) => entry.keep).map((entry) => entry.keep);
  await client.query('DELETE FROM public.product_gallery_photo WHERE product_slug = $1 AND NOT (id = ANY($2::uuid[]))', [slug, keep]);
  for (const [index, entry] of entries.entries()) {
    if (entry.keep) {
      await client.query('UPDATE public.product_gallery_photo SET position = $3 WHERE id = $1 AND product_slug = $2', [entry.keep, slug, index + 1]);
    } else {
      await client.query(
        'INSERT INTO public.product_gallery_photo (id, product_slug, position, content_type, data) VALUES ($1, $2, $3, $4, $5)',
        [randomUUID(), slug, index + 1, entry.photo.type, entry.photo.bytes],
      );
    }
  }
}

// For the editor: every extra photo, whatever the product's status.
export async function readAdminGallery(database, slug) {
  if (!await galleryAvailable(database)) return null;
  const { rows } = await database.query('SELECT id FROM public.product_gallery_photo WHERE product_slug = $1 ORDER BY position', [slug]);
  return rows.map((row) => ({ id: row.id, url: galleryPhotoUrl(slug, row.id) }));
}

// For the shop: extra photos of a published product, described for screen readers by name and number.
export async function readProductGallery(database, slug) {
  if (!await galleryAvailable(database)) return [];
  const { rows } = await database.query(`
    SELECT g.id, p.name FROM public.product_gallery_photo g JOIN public.catalog_product p ON p.slug = g.product_slug
    WHERE g.product_slug = $1 AND p.status = 'published' ORDER BY g.position
  `, [slug]);
  return rows.map((row, index) => ({ url: galleryPhotoUrl(slug, row.id), alt: row.name + ', photo ' + (index + 2) }));
}

export async function readStoredGalleryPhoto(database, slug, id) {
  const { rows: [row] } = await database.query(`
    SELECT g.content_type AS type, g.data AS bytes, p.status
    FROM public.product_gallery_photo g JOIN public.catalog_product p ON p.slug = g.product_slug
    WHERE g.product_slug = $1 AND g.id = $2
  `, [slug, id]);
  return row ?? null;
}

export function isGalleryPhotoId(value) {
  return typeof value === 'string' && uuid.test(value);
}
