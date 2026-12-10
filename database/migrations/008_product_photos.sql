BEGIN;

CREATE TABLE public.product_photo (
    product_slug text PRIMARY KEY CHECK (product_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    content_type text NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
    data bytea NOT NULL CHECK (octet_length(data) BETWEEN 1 AND 1048576),
    updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.product_photo ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.product_photo FROM PUBLIC, anon, authenticated;

COMMIT;
