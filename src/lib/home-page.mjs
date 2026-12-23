import { categories } from './catalog.mjs';
import { guestField as field } from './guest-input.mjs';

export const newPiecesLimit = 8;
// A piece added within this many days carries the New badge.
export const newBadgeDays = 30;
// Most loved stays hidden until this many different pieces have sold, so it never shows a thin or made-up list.
export const mostLovedSize = 4;
export const seasonPickLimit = 4;
export const seasonTitleLength = 80;
export const seasonMessageLength = 240;

// Starting points for the seasonal section. Staff can change the words before saving.
export const seasonPresets = [
  { id: 'dashain-tihar', title: 'Gifts for Dashain and Tihar', message: 'Handmade pieces to give, wear and keep through the festival season.' },
  { id: 'valentines', title: 'For someone you love', message: 'Bouquets that never wilt and keepsakes stitched by hand, ready for Valentine’s Day.' },
  { id: 'mothers-day', title: 'For Mother’s Day', message: 'Soft layers and keepsakes to thank her, made one at a time in our studio.' },
  { id: 'winter', title: 'Winter warmth', message: 'Sweaters and hats in soft yarn for the colder months.' },
];

const emptySettings = { storySlug: null, season: { enabled: false, title: '', message: '', slugs: [] } };

// Reads the studio's home page form. publishedSlugs limits choices to pieces customers can see.
export function readHomeSettingsInput(form, publishedSlugs) {
  const published = new Set(publishedSlugs);
  const storySlug = field(form, 'storySlug') || null;
  if (storySlug && !published.has(storySlug)) return { error: 'Choose a published piece for the story, or none.' };

  const enabled = form.get('seasonEnabled') === 'on';
  const title = field(form, 'seasonTitle');
  const message = field(form, 'seasonMessage').replace(/\r\n/g, '\n');
  const slugs = [...new Set(form.getAll('seasonSlugs').filter((slug) => typeof slug === 'string' && slug))];
  if (title.length > seasonTitleLength) return { error: 'Keep the seasonal title within ' + seasonTitleLength + ' characters.' };
  if (message.length > seasonMessageLength) return { error: 'Keep the seasonal message within ' + seasonMessageLength + ' characters.' };
  if (slugs.length > seasonPickLimit) return { error: 'Choose up to ' + seasonPickLimit + ' pieces for the seasonal section.' };
  if (slugs.some((slug) => !published.has(slug))) return { error: 'One of the seasonal pieces is no longer published. Reload the page and choose again.' };
  if (enabled && !title) return { error: 'Give the seasonal section a title before switching it on.' };
  if (enabled && slugs.length === 0) return { error: 'Choose at least one piece for the seasonal section before switching it on.' };
  return { settings: { storySlug, season: { enabled, title, message, slugs } } };
}

// Whether a piece added at createdAt still carries the New label. Used on the home page and the product page.
export function isNewPiece(createdAt, now = Date.now()) {
  if (!createdAt) return false;
  const age = now - new Date(createdAt).getTime();
  return age >= 0 && age <= newBadgeDays * 24 * 60 * 60 * 1000;
}

// Turns the catalog and the stored home page data into what each section shows.
// Sections that have nothing honest to show come back empty, and the page leaves them out.
export function buildHomeSections(products, data = {}, { now = Date.now() } = {}) {
  const bySlug = new Map(products.map((product) => [product.slug, product]));
  const settings = data.settings ?? emptySettings;
  const secondPhotos = data.secondPhotos ?? {};
  const pick = (slugs) => slugs.map((slug) => bySlug.get(slug)).filter(Boolean);

  const ordered = data.newest ? pick(data.newest.map((entry) => entry.slug)) : products;
  const added = new Map((data.newest ?? []).map((entry) => [entry.slug, entry.createdAt]));
  const newPieces = ordered.slice(0, newPiecesLimit).map((product) => ({
    product,
    isNew: data.preview ? true : isNewPiece(added.get(product.slug), now),
    secondImage: secondPhotos[product.slug] ?? null,
  }));

  const counts = Object.fromEntries(categories.map(({ id }) => [id, 0]));
  for (const product of products) if (Object.hasOwn(counts, product.category)) counts[product.category] += 1;

  const lovedProducts = pick(data.bestSellers ?? []).slice(0, mostLovedSize);
  const mostLoved = lovedProducts.length === mostLovedSize
    ? lovedProducts.map((product) => ({ product, secondImage: secondPhotos[product.slug] ?? null }))
    : [];

  const { season } = settings;
  const seasonPieces = season.enabled && season.title ? pick(season.slugs).slice(0, seasonPickLimit) : [];

  return {
    justFinished: newPieces[0]?.product ?? null,
    newPieces,
    counts,
    story: settings.storySlug ? bySlug.get(settings.storySlug) ?? null : null,
    mostLoved,
    season: seasonPieces.length ? { title: season.title, message: season.message, products: seasonPieces } : null,
  };
}

// The different colours a piece comes in, in the order staff listed them.
export function colourNames(product) {
  return [...new Set(product.variants.map((variant) => variant.colorName))];
}

// Sample choices so the store preview shows every section.
export const previewHomeData = {
  preview: true,
  settings: {
    storySlug: 'ripple-sweater',
    season: { enabled: true, title: 'Winter warmth', message: 'Sweaters and hats in soft yarn for the colder months.', slugs: ['ripple-sweater', 'ridge-hat', 'heirloom-bunny'] },
  },
  bestSellers: ['heirloom-bunny', 'soft-bloom-bouquet', 'ridge-hat', 'loop-market-bag'],
};
