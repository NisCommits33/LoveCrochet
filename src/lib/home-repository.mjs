import { galleryAvailable, galleryPhotoUrl } from './product-gallery.mjs';
import { ordersAvailable } from './order-repository.mjs';

// Home page settings, product dates and newsletter sign-ups arrive with migration 014.
export async function homeSettingsAvailable(database) {
  const { rows } = await database.query("SELECT to_regclass('public.home_setting') IS NOT NULL AS available");
  return rows[0].available;
}

export async function readHomeSettings(database) {
  const { rows: [row] } = await database.query(
    'SELECT story_slug, season_enabled, season_title, season_message, season_slugs FROM public.home_setting WHERE id',
  );
  if (!row) return null;
  return {
    storySlug: row.story_slug,
    season: { enabled: row.season_enabled, title: row.season_title, message: row.season_message, slugs: row.season_slugs ?? [] },
  };
}

export async function saveHomeSettings(database, { storySlug, season }, adminId) {
  await database.query(`
    UPDATE public.home_setting
    SET story_slug = $1, season_enabled = $2, season_title = $3, season_message = $4, season_slugs = $5::text[],
        updated_at = now(), updated_by = $6
    WHERE id
  `, [storySlug, season.enabled, season.title, season.message, season.slugs, adminId]);
}

// Published pieces, newest first. Before migration 014 there is no date, so the order falls back to the name.
export async function readNewestProducts(database, limit) {
  const { rows } = await database.query(`
    SELECT slug, (to_jsonb(p) ->> 'created_at')::timestamptz AS created_at
    FROM public.catalog_product p WHERE status = 'published'
    ORDER BY (to_jsonb(p) ->> 'created_at')::timestamptz DESC NULLS LAST, name, slug
    LIMIT $1
  `, [limit]);
  return rows.map((row) => ({ slug: row.slug, createdAt: row.created_at ? new Date(row.created_at).toISOString() : null }));
}

// Pieces by units sold in orders that were not cancelled, best first.
export async function readBestSellers(database, limit) {
  const { rows } = await database.query(`
    SELECT item ->> 'productSlug' AS slug, sum((item ->> 'quantity')::integer) AS units
    FROM public.customer_order o, jsonb_array_elements(o.items) item
    WHERE o.status <> 'cancelled' AND item ->> 'productSlug' IS NOT NULL
    GROUP BY 1 ORDER BY units DESC, slug LIMIT $1
  `, [limit]);
  return rows.map((row) => row.slug);
}

// The first extra photo of each published piece, shown when a shopper hovers over its card.
export async function readSecondPhotos(database) {
  const { rows } = await database.query(`
    SELECT DISTINCT ON (g.product_slug) g.product_slug AS slug, g.id
    FROM public.product_gallery_photo g JOIN public.catalog_product p ON p.slug = g.product_slug
    WHERE p.status = 'published' ORDER BY g.product_slug, g.position
  `);
  return Object.fromEntries(rows.map((row) => [row.slug, galleryPhotoUrl(row.slug, row.id)]));
}

// Everything the home page needs beyond the catalog. Each part is skipped until its migration is applied.
export async function readHomeData(database, { newestLimit, bestSellerLimit }) {
  const [settingsReady, galleryReady, ordersReady] = await Promise.all([
    homeSettingsAvailable(database), galleryAvailable(database), ordersAvailable(database),
  ]);
  const [settings, newest, bestSellers, secondPhotos] = await Promise.all([
    settingsReady ? readHomeSettings(database) : null,
    readNewestProducts(database, newestLimit),
    ordersReady ? readBestSellers(database, bestSellerLimit) : [],
    galleryReady ? readSecondPhotos(database) : {},
  ]);
  return { settings, newest, bestSellers, secondPhotos };
}

// Saving the same address twice is not an error, and the reply never says whether it was already on the list.
export async function saveNewsletterSignup(database, email) {
  await database.query('INSERT INTO public.newsletter_signup (email) VALUES ($1) ON CONFLICT DO NOTHING', [email.toLowerCase()]);
}

export async function listNewsletterSignups(database) {
  const { rows } = await database.query('SELECT email, created_at FROM public.newsletter_signup ORDER BY created_at DESC, email');
  return rows;
}
