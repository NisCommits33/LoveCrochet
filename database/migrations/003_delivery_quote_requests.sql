BEGIN;

CREATE TABLE public.delivery_quote_request (
    request_key uuid PRIMARY KEY,
    request_hash text NOT NULL CHECK (length(request_hash) = 64),
    reference text NOT NULL UNIQUE,
    customer_name text NOT NULL,
    phone text NOT NULL,
    email text,
    district text NOT NULL,
    city text NOT NULL,
    method text NOT NULL CHECK (method IN ('cargo', 'air')),
    items jsonb NOT NULL CHECK (jsonb_typeof(items) = 'array' AND jsonb_array_length(items) > 0),
    subtotal bigint NOT NULL CHECK (subtotal > 0),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX delivery_quote_request_recent ON public.delivery_quote_request (created_at DESC, reference DESC);

ALTER TABLE public.delivery_quote_request ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.delivery_quote_request FROM PUBLIC, anon, authenticated;

COMMIT;
