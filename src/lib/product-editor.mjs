// Helpers for the studio's product editor. Pure functions, so they can be tested without a browser.

// Suggested starting values for each category. Staff can save their own over these on their device.
export const categoryDefaults = {
  bouquets: { sizes: ['One size'], material: 'Cotton yarn and wrapped stems', care: 'Keep dry and dust gently.' },
  'dolls-plush': { sizes: ['One size'], material: 'Cotton blend yarn and soft filling', care: 'Spot clean and air dry.' },
  bags: { sizes: ['One size'], material: 'Cotton cord', care: 'Hand wash cold and lay flat to dry.' },
  accessories: { sizes: ['One size'], material: 'Cotton yarn', care: 'Spot clean gently.' },
  sweaters: { sizes: ['S', 'M', 'L'], material: 'Wool blend yarn', care: 'Hand wash cold and dry flat.' },
  hats: { sizes: ['Adult', 'Kids'], material: 'Wool blend yarn', care: 'Hand wash cold and dry flat.' },
};

export function slugFromName(name) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}

// Adds a tag unless it is empty, too long or already there (ignoring case).
export function addTag(tags, value, max = 50) {
  const tag = value.trim().replace(/\s+/g, ' ').slice(0, max);
  return tag && !tags.some((item) => item.toLowerCase() === tag.toLowerCase()) ? [...tags, tag] : tags;
}

const key = (color, size) => JSON.stringify([color.toLowerCase(), size.toLowerCase()]);

// One row for every colour and size, keeping the price and stock already typed for a combination.
// excluded holds the combinations the person removed. At most 30 rows, the most the shop accepts.
export function buildRows(colors, sizes, previous = [], excluded = []) {
  const known = new Map(previous.map((row) => [key(row.colorName, row.size), row]));
  const removed = new Set(excluded);
  const rows = [];
  for (const colorName of colors) {
    for (const size of sizes) {
      const id = key(colorName, size);
      if (removed.has(id)) continue;
      const before = known.get(id);
      rows.push({ id, colorName, size, price: before?.price ?? '', stock: before?.stock ?? '1' });
    }
  }
  return rows.slice(0, 30);
}

// Turns saved variants back into tags, rows and the combinations that were never offered.
export function rowsFromVariants(variants = []) {
  const colors = [...new Set(variants.map((variant) => variant.colorName))];
  const sizes = [...new Set(variants.map((variant) => variant.size))];
  const present = new Set(variants.map((variant) => key(variant.colorName, variant.size)));
  const excluded = colors.flatMap((color) => sizes.map((size) => key(color, size))).filter((id) => !present.has(id));
  const previous = variants.map((variant) => ({ colorName: variant.colorName, size: variant.size, price: String(variant.price), stock: String(variant.stock) }));
  return { colors, sizes, excluded, rows: buildRows(colors, sizes, previous, excluded) };
}

export const rowKey = key;

const whole = (value) => /^\d+$/.test(String(value).trim());

// What still stands between this product and the shop. Mirrors the checks the server makes on publishing.
export function publishChecklist({ name, category, description, hasPhoto, saleType, rows, customMin, customMax }) {
  const priced = rows.length > 0 && rows.every((row) => whole(row.price) && Number(row.price) > 0 && whole(row.stock));
  const range = whole(customMin) && whole(customMax) && Number(customMin) > 0 && Number(customMax) >= Number(customMin);
  return [
    { id: 'name', label: 'Name and category', done: Boolean(name.trim() && category) },
    { id: 'photo', label: 'Photo', done: hasPhoto },
    { id: 'description', label: 'Description', done: Boolean(description.trim()) },
    saleType === 'custom'
      ? { id: 'price', label: 'Price range', done: range }
      : { id: 'price', label: rows.length ? 'Price and stock for every option' : 'At least one colour and size', done: priced },
  ];
}
