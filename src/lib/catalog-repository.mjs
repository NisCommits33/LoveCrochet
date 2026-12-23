// How many of one made-to-order option can be bought in one order.
export const madeToOrderLimit = 10;

const publishedCatalog = `
  SELECT p.slug, p.name, p.category_id, p.description, p.material, p.care,
         p.cover_url, p.cover_alt, p.custom_min, p.custom_max,
         (to_jsonb(p) ->> 'making_hours')::integer AS making_hours, COALESCE(to_jsonb(p) ->> 'making_story', '') AS making_story,
         COALESCE((to_jsonb(p) ->> 'made_to_order')::boolean, false) AS made_to_order, (to_jsonb(p) ->> 'lead_days')::integer AS lead_days,
         to_jsonb(p) ->> 'created_at' AS created_at,
         v.id AS variant_id, v.color_name, v.size_name, v.price, v.stock
  FROM catalog_product p
  LEFT JOIN catalog_variant v ON v.product_slug = p.slug AND v.active
  WHERE p.status = 'published' AND (v.id IS NOT NULL OR p.custom_min IS NOT NULL)
  ORDER BY p.name, p.slug, v.display_rank, v.id
`;

export async function readPublishedProducts(database) {
  const { rows } = await database.query(publishedCatalog);
  const products = new Map();

  for (const row of rows) {
    if (!products.has(row.slug)) {
      products.set(row.slug, {
        slug: row.slug,
        name: row.name,
        category: row.category_id,
        description: row.description,
        material: row.material,
        care: row.care,
        makingHours: row.making_hours,
        makingStory: row.making_story,
        madeToOrder: row.made_to_order,
        leadDays: row.lead_days,
        // When the piece was added, once migration 014 is applied; otherwise null.
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
        image: row.cover_url ? { url: row.cover_url, alt: row.cover_alt } : null,
        customRange: row.custom_min === null ? null : [row.custom_min, row.custom_max],
        variants: [],
      });
    }

    if (row.variant_id !== null) {
      products.get(row.slug).variants.push({
        id: row.variant_id,
        colorName: row.color_name,
        size: row.size_name,
        price: row.price,
        // A made-to-order piece is never sold out; the limit only caps one order line.
        stock: row.made_to_order ? madeToOrderLimit : row.stock,
        ...(row.made_to_order && { madeToOrder: true }),
      });
    }
  }

  return [...products.values()];
}
