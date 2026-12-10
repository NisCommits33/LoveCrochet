BEGIN;

CREATE TABLE public.custom_request (
  request_key uuid PRIMARY KEY,
  request_hash text NOT NULL CHECK (length(request_hash) = 64),
  reference text NOT NULL UNIQUE CHECK (reference ~ '^LCC-[0-9A-F]{16}$'),
  product_slug text,
  product_name text,
  category text NOT NULL CHECK (category IN ('bouquets', 'dolls-plush', 'bags', 'accessories', 'sweaters', 'hats')),
  customer_name text NOT NULL,
  phone text NOT NULL,
  email text,
  color text NOT NULL CHECK (length(color) <= 120),
  measurements text NOT NULL CHECK (length(measurements) <= 240),
  design text NOT NULL CHECK (length(design) BETWEEN 1 AND 2000),
  photo_type text,
  photo bytea,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((product_slug IS NULL) = (product_name IS NULL)),
  CHECK (
    (photo_type IS NULL AND photo IS NULL)
    OR (photo_type IS NOT NULL AND photo_type IN ('image/jpeg', 'image/png', 'image/webp')
      AND photo IS NOT NULL AND octet_length(photo) BETWEEN 1 AND 524288)
  )
);

CREATE INDEX custom_request_recent ON public.custom_request (created_at DESC, reference DESC);
ALTER TABLE public.custom_request ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.custom_request FROM PUBLIC, anon, authenticated;

COMMIT;
