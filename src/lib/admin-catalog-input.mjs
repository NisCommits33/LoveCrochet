import { categories } from './catalog.mjs';

export class ProductInputError extends Error {}

export function isAllowedAdmin(id, allowlist) {
  return Boolean(id && (allowlist ?? '').split(',').some((entry) => entry.trim() === id));
}

function text(value, label, maximum, required = false) {
  const cleaned = typeof value === 'string' ? value.trim() : '';
  if (!cleaned && required) throw new ProductInputError(label + ' is required.');
  if (cleaned.length > maximum) throw new ProductInputError(label + ' must be at most ' + maximum + ' characters.');
  return cleaned;
}

function integer(value, label, min, max = 2147483647) {
  const number = /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new ProductInputError(label + ' must be a whole number ' + (max === 2147483647 ? 'of at least ' + min : 'from ' + min + ' to ' + max) + '.');
  }
  return number;
}

export function validateProductInput(input, status) {
  if (!['draft', 'published'].includes(status)) throw new ProductInputError('Choose a valid product status.');
  const slug = text(input.slug, 'Product URL', 80, true);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    throw new ProductInputError('Use lowercase letters, digits and hyphens for the product URL.');
  }
  if (slug === 'new') throw new ProductInputError('Choose a product URL other than “new”.');
  const name = text(input.name, 'Product name', 120, true);
  const category = categories.find((item) => item.id === input.category)?.id;
  if (!category) throw new ProductInputError('Choose a product category.');

  const coverUrl = text(input.coverUrl, 'Cover photo URL', 2000);
  const coverAlt = text(input.coverAlt, 'Cover photo description', 220);
  if (coverUrl && !coverAlt) throw new ProductInputError('Add a short photo description for the cover photo, or remove the photo.');
  if (coverAlt && !coverUrl) throw new ProductInputError('A photo description was entered but no photo was received. Choose the photo again, or clear the description.');
  if (coverUrl) {
    const validPath = /^\/[^/]/.test(coverUrl);
    const validHttps = URL.canParse(coverUrl) && new URL(coverUrl).protocol === 'https:';
    if ((!validPath && !validHttps) || /[\s\\]/.test(coverUrl)) {
      throw new ProductInputError('Use an HTTPS photo URL or a site-relative path.');
    }
  }

  const saleType = input.saleType;
  if (saleType !== undefined && !['ready', 'custom'].includes(saleType)) {
    throw new ProductInputError('Choose whether the product is ready to ship or made to order.');
  }
  // Made to order: bought at a fixed price per option like ready-to-ship, but made after the order, so stock is not counted.
  const madeToOrder = saleType === 'custom';
  const submittedVariants = input.variants;
  if (!Array.isArray(submittedVariants) || submittedVariants.length > 30) {
    throw new ProductInputError('Use up to 30 options per product.');
  }
  const options = new Set();
  const variants = submittedVariants.map((variant, index) => {
    const named = typeof variant.colorName === 'string' && variant.colorName.trim() && typeof variant.size === 'string' && variant.size.trim();
    const label = named ? variant.colorName.trim() + ' · ' + variant.size.trim() : 'Variant ' + (index + 1);
    const colorName = text(variant.colorName, label + ' color', 50, true);
    const size = text(variant.size, label + ' size', 50, true);
    const key = JSON.stringify([colorName.toLowerCase(), size.toLowerCase()]);
    if (options.has(key)) throw new ProductInputError('Duplicate color and size combination.');
    options.add(key);
    return { colorName, size, price: integer(variant.price, label + ' price', 1), stock: madeToOrder ? 0 : integer(variant.stock, label + ' stock', 0) };
  });

  const description = text(input.description, 'Description', 3000);
  if (status === 'published') {
    if (!coverUrl || !description) throw new ProductInputError('Add a description and cover photo before publishing.');
    if (!variants.length) throw new ProductInputError('Add at least one colour and size with a price before publishing.');
  }
  return {
    // Price ranges are no longer used: every product is bought at a fixed price per option.
    slug, name, category, status, description, coverUrl, coverAlt, customMin: null, customMax: null, variants, madeToOrder,
    leadDays: madeToOrder && input.leadDays ? integer(input.leadDays, 'Days to make', 1, 180) : null,
    material: text(input.material, 'Materials', 250), care: text(input.care, 'Care', 500),
    makingHours: input.makingHours ? integer(input.makingHours, 'Hours to make', 1, 2000) : null,
    makingStory: text(input.makingStory, 'Making story', 1500),
  };
}
