BEGIN;

CREATE TABLE public.member_discount (
    id boolean PRIMARY KEY DEFAULT true CHECK (id),
    enabled boolean NOT NULL DEFAULT false,
    kind text NOT NULL DEFAULT 'percent' CHECK (kind IN ('percent', 'amount')),
    value integer NOT NULL DEFAULT 10 CHECK (value >= 1),
    min_subtotal integer NOT NULL DEFAULT 0 CHECK (min_subtotal >= 0),
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT member_discount_percent CHECK (kind <> 'percent' OR value <= 90)
);

INSERT INTO public.member_discount (id) VALUES (true);

ALTER TABLE public.member_discount ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.member_discount FROM PUBLIC, anon, authenticated;

ALTER TABLE public.customer_order
    ADD COLUMN user_id uuid,
    ADD COLUMN discount integer NOT NULL DEFAULT 0 CHECK (discount >= 0);

CREATE INDEX customer_order_user ON public.customer_order (user_id, created_at DESC) WHERE user_id IS NOT NULL;
-- One discounted order per account. A cancelled order gives the discount back.
CREATE UNIQUE INDEX customer_order_one_discount ON public.customer_order (user_id)
    WHERE discount > 0 AND status <> 'cancelled';

COMMIT;
