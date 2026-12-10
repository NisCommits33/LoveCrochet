BEGIN;

-- The storefront reads through a server-side PostgreSQL connection.
-- The Supabase browser roles do not need access to the catalog tables.
ALTER TABLE public.catalog_product ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_variant ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE
    public.catalog_product,
    public.catalog_variant
FROM PUBLIC, anon, authenticated;

COMMIT;
