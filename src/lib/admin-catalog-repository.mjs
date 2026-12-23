import { randomUUID } from 'node:crypto';
import { shopExtrasAvailable } from './restock-repository.mjs';
import { ProductInputError, validateProductInput } from './admin-catalog-input.mjs';

// Made-to-order products arrive with migration 013.
export async function madeToOrderAvailable(database) {
  const { rows } = await database.query(`SELECT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'catalog_product' AND column_name = 'made_to_order') AS available`);
  return rows[0].available;
}

export async function listAdminProducts(database, { query = '', category = '', status = '', offset = 0, limit = null } = {}) {
  const { rows } = await database.query(`
    SELECT p.slug, p.name, p.category_id AS category, p.status, p.cover_url AS "coverUrl",
           COALESCE(SUM(v.stock), 0)::bigint AS stock, COALESCE((to_jsonb(p) ->> 'made_to_order')::boolean, false) AS "madeToOrder",
           count(v.id)::integer AS options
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
           (to_jsonb(p) ->> 'making_hours')::integer AS "makingHours", COALESCE(to_jsonb(p) ->> 'making_story', '') AS "makingStory",
           COALESCE((to_jsonb(p) ->> 'made_to_order')::boolean, false) AS "madeToOrder", (to_jsonb(p) ->> 'lead_days')::integer AS "leadDays"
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

const asText = (value) => (value === null || value === undefined ? '' : String(value));

// Changes the status of several products. Publishing applies the same checks as the product editor,
// and a product that is not ready is skipped with the reason.
export async function setProductsStatus(database, slugs, status) {
  const skipped = [];
  const ready = [];
  for (const slug of slugs) {
    const product = await readAdminProduct(database, slug);
    if (!product) continue;
    if (status === 'published') {
      try {
        validateProductInput({
          ...product, slug, saleType: product.madeToOrder ? 'custom' : 'ready', leadDays: asText(product.leadDays),
          customMin: asText(product.customMin), customMax: asText(product.customMax), makingHours: asText(product.makingHours),
          variants: product.variants.map((variant) => ({ ...variant, price: asText(variant.price), stock: asText(variant.stock) })),
        }, 'published');
      } catch (error) {
        if (!(error instanceof ProductInputError)) throw error;
        skipped.push({ name: product.name, reason: error.message.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase()) });
        continue;
      }
    }
    ready.push(slug);
  }
  const { rowCount } = ready.length
    ? await database.query('UPDATE public.catalog_product SET status = $2 WHERE slug = ANY($1::text[]) AND status <> $2', [ready, status])
    : { rowCount: 0 };
  return { changed: rowCount ?? 0, skipped };
}

// withinSave runs before COMMIT, so photos and details are saved together or not at all.
export async function saveAdminProduct(database, product, existingSlug, { withinSave } = {}) {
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

    if (await madeToOrderAvailable(database)) {
      await database.query('UPDATE public.catalog_product SET made_to_order = $2, lead_days = $3 WHERE slug = $1', [values[0], product.madeToOrder, product.leadDays]);
    } else if (product.madeToOrder) {
      throw new ProductInputError('Made-to-order products need database update 013. Ask the developer to apply it.');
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
    if (withinSave) await withinSave(database);
    await database.query('COMMIT');
  } catch (error) {
    await database.query('ROLLBACK');
    throw error;
  }
}
