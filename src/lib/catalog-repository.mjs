const publishedCatalog = `
  SELECT p.slug, p.name, p.category_id, p.description, p.material, p.care,
         p.cover_url, p.cover_alt, p.custom_min, p.custom_max,
         (to_jsonb(p) ->> 'making_hours')::integer AS making_hours, COALESCE(to_jsonb(p) ->> 'making_story', '') AS making_story,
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
        stock: row.stock,
      });
    }
  }

  return [...products.values()];
}
