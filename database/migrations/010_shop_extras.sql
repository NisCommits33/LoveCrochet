BEGIN;

-- Making-of story shown on the product page.
ALTER TABLE public.catalog_product
    ADD COLUMN making_hours integer CHECK (making_hours IS NULL OR making_hours BETWEEN 1 AND 2000),
    ADD COLUMN making_story text NOT NULL DEFAULT '' CHECK (length(making_story) <= 1500);

-- { note, wrap, recipient: { name, phone } | null }
ALTER TABLE public.customer_order
    ADD COLUMN gift jsonb CHECK (gift IS NULL OR jsonb_typeof(gift) = 'object');

-- One row per address and variant. The row is deleted once its email is sent.
CREATE TABLE public.restock_request (
    variant_id text NOT NULL REFERENCES public.catalog_variant (id) ON DELETE CASCADE,
    email text NOT NULL CHECK (length(email) BETWEEN 3 AND 254 AND email = lower(email)),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (variant_id, email)
);

CREATE INDEX restock_request_email ON public.restock_request (email);

ALTER TABLE public.restock_request ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.restock_request FROM PUBLIC, anon, authenticated;

COMMIT;
