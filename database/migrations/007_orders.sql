BEGIN;

CREATE TABLE public.customer_order (
    request_key uuid PRIMARY KEY,
    request_hash text NOT NULL CHECK (length(request_hash) = 64),
    reference text NOT NULL UNIQUE CHECK (reference ~ '^LCO-[0-9A-F]{16}$'),
    customer_name text NOT NULL,
    phone text NOT NULL,
    email text,
    district text NOT NULL,
    city text NOT NULL,
    method text NOT NULL CHECK (method IN ('cargo', 'air')),
    payment_method text NOT NULL CHECK (payment_method IN ('cod', 'transfer')),
    status text NOT NULL DEFAULT 'placed' CHECK (status IN ('placed', 'confirmed', 'shipped', 'delivered', 'cancelled')),
    items jsonb NOT NULL CHECK (jsonb_typeof(items) = 'array' AND jsonb_array_length(items) > 0),
    subtotal bigint NOT NULL CHECK (subtotal > 0),
    delivery_fee integer CHECK (delivery_fee IS NULL OR delivery_fee >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX customer_order_recent ON public.customer_order (created_at DESC, reference DESC);

ALTER TABLE public.customer_order ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.customer_order FROM PUBLIC, anon, authenticated;

COMMIT;
