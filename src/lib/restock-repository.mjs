const pendingPerEmail = 20;

// Gift details, making-of stories and restock emails all arrive with migration 010.
export async function shopExtrasAvailable(database) {
  const { rows } = await database.query("SELECT to_regclass('public.restock_request') IS NOT NULL AS available");
  return rows[0].available;
}

export async function saveRestockRequest(database, variantId, email) {
  const address = email.toLowerCase();
  const { rows: [variant] } = await database.query(`
    SELECT v.stock, (SELECT count(*)::integer FROM public.restock_request WHERE email = $2 AND variant_id <> $1) AS pending
    FROM public.catalog_variant v JOIN public.catalog_product p ON p.slug = v.product_slug
    WHERE v.id = $1 AND v.active AND p.status = 'published'
  `, [variantId, address]);
  if (!variant) return { error: 'This option is no longer listed.' };
  if (variant.stock > 0) return { error: 'This option is back in stock. Reload the page to order it.' };
  if (variant.pending >= pendingPerEmail) return { error: 'This email is already waiting for ' + pendingPerEmail + ' pieces.' };
  await database.query(
    'INSERT INTO public.restock_request (variant_id, email) VALUES ($1, $2) ON CONFLICT DO NOTHING', [variantId, address],
  );
  return { saved: true };
}

// Removes and returns one request whose variant can be bought again. Two staff saves at once never claim the same row.
export async function claimRestockRequest(database) {
  const { rows: [row] } = await database.query(`
    WITH next AS (
      SELECT r.variant_id, r.email, p.slug, p.name, v.color_name, v.size_name, v.price
      FROM public.restock_request r
      JOIN public.catalog_variant v ON v.id = r.variant_id
      JOIN public.catalog_product p ON p.slug = v.product_slug
      WHERE v.active AND v.stock > 0 AND p.status = 'published'
      ORDER BY r.created_at LIMIT 1
      FOR UPDATE OF r SKIP LOCKED
    )
    DELETE FROM public.restock_request r USING next
    WHERE r.variant_id = next.variant_id AND r.email = next.email
    RETURNING next.*, r.created_at
  `);
  return row ?? null;
}

export async function returnRestockRequest(database, { variant_id, email, created_at }) {
  await database.query(
    'INSERT INTO public.restock_request (variant_id, email, created_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
    [variant_id, email, created_at],
  );
}
