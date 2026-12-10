BEGIN;

CREATE TABLE catalog_product (
    slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name text NOT NULL CHECK (btrim(name) <> ''),
    category_id text NOT NULL CHECK (
        category_id IN ('bouquets', 'dolls-plush', 'bags', 'accessories', 'sweaters', 'hats')
    ),
    status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    description text NOT NULL DEFAULT '',
    material text NOT NULL DEFAULT '',
    care text NOT NULL DEFAULT '',
    cover_url text,
    cover_alt text,
    custom_min integer,
    custom_max integer,
    CONSTRAINT catalog_custom_range CHECK (
        (custom_min IS NULL AND custom_max IS NULL)
        OR (custom_min IS NOT NULL AND custom_max IS NOT NULL AND custom_min > 0 AND custom_max >= custom_min)
    ),
    CONSTRAINT catalog_cover CHECK (
        (cover_url IS NULL AND cover_alt IS NULL)
        OR (
            cover_url IS NOT NULL AND cover_alt IS NOT NULL AND btrim(cover_alt) <> ''
            AND cover_url !~ '[[:space:]\\]'
            AND (cover_url ~ '^/[^/]' OR cover_url ~ '^https://[^/]+')
        )
    )
);

CREATE TABLE catalog_variant (
    id text PRIMARY KEY CHECK (btrim(id) <> ''),
    product_slug text NOT NULL REFERENCES catalog_product (slug),
    color_name text NOT NULL CHECK (btrim(color_name) <> ''),
    size_name text NOT NULL CHECK (btrim(size_name) <> ''),
    price integer NOT NULL CHECK (price > 0),
    stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
    active boolean NOT NULL DEFAULT true,
    display_rank integer NOT NULL DEFAULT 0 CHECK (display_rank >= 0),
    CONSTRAINT catalog_variant_option UNIQUE (product_slug, color_name, size_name)
);

COMMIT;
