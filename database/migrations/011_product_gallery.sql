BEGIN;

-- Up to five extra photos per product, shown after the main photo. Each photo keeps its id for life,
-- so a new upload gets a new address and browsers can cache old ones safely.
CREATE TABLE public.product_gallery_photo (
    id uuid PRIMARY KEY,
    product_slug text NOT NULL REFERENCES public.catalog_product (slug) ON UPDATE CASCADE ON DELETE CASCADE,
    position smallint NOT NULL CHECK (position BETWEEN 1 AND 5),
    content_type text NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
    data bytea NOT NULL CHECK (octet_length(data) BETWEEN 1 AND 1048576),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX product_gallery_photo_product ON public.product_gallery_photo (product_slug, position);

ALTER TABLE public.product_gallery_photo ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.product_gallery_photo FROM PUBLIC, anon, authenticated;

COMMIT;
