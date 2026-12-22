export const categories = [
  { id: 'bouquets', name: 'Bouquets' },
  { id: 'dolls-plush', name: 'Dolls & plush' },
  { id: 'bags', name: 'Bags' },
  { id: 'accessories', name: 'Accessories' },
  { id: 'sweaters', name: 'Sweaters' },
  { id: 'hats', name: 'Hats' },
];

// Illustrative fixtures only. Live product and inventory records will come from the admin catalog.
const previewProducts = [
  ['soft-bloom-bouquet', 'Soft Bloom Bouquet', 'bouquets', 'A small bundle of hand-shaped blooms that keeps its color.', 'Cotton yarn and wrapped stems', 'Keep dry and dust gently.', '#EADAD6', [1800, 2900], [['Lavender', 'Six stems', 1800, 4], ['Blush', 'Nine stems', 2400, 2]]],
  ['heirloom-bunny', 'Heirloom Bunny', 'dolls-plush', 'A floppy-eared companion with soft, rounded stitches.', 'Cotton blend yarn and fabric filling', 'Spot clean and air dry.', '#E9E0CC', [1400, 2500], [['Oat', 'Small', 1400, 5], ['Cocoa', 'Medium', 1900, 0]]],
  ['loop-market-bag', 'Loop Market Bag', 'bags', 'An open-stitch bag for a few everyday essentials.', 'Cotton cord', 'Hand wash cold and lay flat.', '#DEDCCB', [1700, 2800], [['Olive', 'One size', 1900, 3], ['Oat', 'One size', 1900, 2]]],
  ['petal-bookmark', 'Petal Bookmark', 'accessories', 'A slim floral marker for the book you always carry.', 'Mercerized cotton', 'Spot clean gently.', '#E5D5DC', [450, 900], [['Rose', 'One size', 450, 6], ['Plum', 'One size', 500, 4]]],
  ['ripple-sweater', 'Ripple Sweater', 'sweaters', 'An easy-fit layer with soft ridges and relaxed sleeves.', 'Wool blend yarn', 'Hand wash cold and dry flat.', '#E3D0C8', [4800, 7800], [['Oat', 'Small', 5200, 0], ['Oat', 'Medium', 5200, 1], ['Plum', 'Large', 5600, 0]]],
  ['ridge-hat', 'Ridge Hat', 'hats', 'A classic ribbed crochet hat with a comfortably folded brim.', 'Wool blend yarn', 'Hand wash cold and dry flat.', '#E0D0DB', [1200, 2200], [['Oat', 'Adult', 1200, 3], ['Plum', 'Adult', 1400, 1]]],
];

export const products = previewProducts.map(
  ([slug, name, category, description, material, care, color, customRange, variants]) => ({
    slug, name, category, description, material, care, color, customRange,
    variants: variants.map(([colorName, size, price, stock], index) => ({
      id: slug + '-' + (index + 1),
      colorName, size, price, stock,
    })),
  }),
);

export function buildInventory(products) {
  return products.flatMap((product) => product.variants.map((variant) => ({
    ...variant,
    productName: product.name,
    productSlug: product.slug,
  })));
}

const rupees = new Intl.NumberFormat('en-NP', { maximumFractionDigits: 0 });

export function formatPrice(amount) {
  return 'NPR ' + rupees.format(amount);
}

export function formatRange([min, max]) {
  return formatPrice(min) + '–' + rupees.format(max);
}

export function productPricing(product) {
  const stockedVariants = product.variants.filter((variant) => variant.stock > 0);
  const pricedVariants = stockedVariants.length ? stockedVariants : product.variants;
  const price = pricedVariants.length ? Math.min(...pricedVariants.map((variant) => variant.price)) : null;
  return {
    price,
    madeToOrder: Boolean(product.madeToOrder),
    ready: !product.madeToOrder && stockedVariants.length > 0,
    from: pricedVariants.some((variant) => variant.price !== price),
  };
}
