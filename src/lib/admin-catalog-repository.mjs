import { randomUUID } from 'node:crypto';
import { shopExtrasAvailable } from './restock-repository.mjs';

export async function listAdminProducts(database, { query = '', category = '', status = '', offset = 0, limit = null } = {}) {
  const { rows } = await database.query(`
    SELECT p.slug, p.name, p.category_id AS category, p.status, p.cover_url AS "coverUrl",
           COALESCE(SUM(v.stock), 0)::bigint AS stock
    FROM public.catalog_product p
    LEFT JOIN public.catalog_variant v ON p.slug = v.product_slug AND v.active
    WHERE (strpos(lower(p.name), lower($1)) > 0 OR strpos(lower(p.slug), lower($1)) > 0 OR $1 = '')
      AND ($2 = '' OR p.category_id = $2)
      AND ($3 = '' OR p.status = $3)
    GROUP BY p.slug
    ORDER BY p.name, p.slug
    LIMIT $4 OFFSET $5
  `, [query, category, status, limit, offset]);
  return rows;
}

export async function readAdminProduct(database, slug) {
  const product = await database.query(`
    SELECT slug, name, category_id AS category, status, description, material, care,
           cover_url AS "coverUrl", cover_alt AS "coverAlt", custom_min AS "customMin", custom_max AS "customMax",
           (to_jsonb(p) ->> 'making_hours')::integer AS "makingHours", COALESCE(to_jsonb(p) ->> 'making_story', '') AS "makingStory"
    FROM public.catalog_product p WHERE slug = $1
  `, [slug]);
  if (!product.rows.length) return null;

  const variants = await database.query(`
    SELECT id, color_name AS "colorName", size_name AS size, price, stock
    FROM public.catalog_variant WHERE product_slug = $1 AND active
    ORDER BY display_rank, id
  `, [slug]);
  return { ...product.rows[0], variants: variants.rows };
}

export async function saveAdminProduct(database, product, existingSlug) {
  const values = [
    existingSlug ?? product.slug, product.name, product.category, product.status, product.description,
    product.material, product.care, product.coverUrl || null, product.coverAlt || null, product.customMin, product.customMax,
  ];
  await database.query('BEGIN');
  try {
    if (existingSlug) {
      const update = await database.query(`
        UPDATE public.catalog_product SET name=$2, category_id=$3, status=$4, description=$5,
          material=$6, care=$7, cover_url=$8, cover_alt=$9, custom_min=$10, custom_max=$11
        WHERE slug=$1
      `, values);
      if (update.rowCount === 0 || update.affectedRows === 0) throw new Error('Product no longer exists.');
    } else {
      await database.query(`
        INSERT INTO public.catalog_product (slug, name, category_id, status, description, material, care,
          cover_url, cover_alt, custom_min, custom_max)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      `, values);
    }

    if (await shopExtrasAvailable(database)) {
      await database.query('UPDATE public.catalog_product SET making_hours = $2, making_story = $3 WHERE slug = $1', [values[0], product.makingHours, product.makingStory]);
    }

    await database.query('UPDATE public.catalog_variant SET active = false WHERE product_slug = $1 AND active', [values[0]]);
    for (const [index, variant] of product.variants.entries()) {
      await database.query(`
        INSERT INTO public.catalog_variant (id, product_slug, color_name, size_name, price, stock, display_rank)
        VALUES ($1,$2,$3,$4,$5,$6,$7)
        ON CONFLICT (product_slug, color_name, size_name) DO UPDATE SET
          price = EXCLUDED.price, stock = EXCLUDED.stock, display_rank = EXCLUDED.display_rank, active = true
      `, [randomUUID(), values[0], variant.colorName, variant.size, variant.price, variant.stock, index]);
    }
    await database.query('COMMIT');
  } catch (error) {
    await database.query('ROLLBACK');
    throw error;
  }
}
