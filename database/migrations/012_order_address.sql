BEGIN;

-- Optional street, tole and house number for delivery.
ALTER TABLE public.customer_order
    ADD COLUMN address text CHECK (address IS NULL OR length(address) BETWEEN 1 AND 160);

COMMIT;
