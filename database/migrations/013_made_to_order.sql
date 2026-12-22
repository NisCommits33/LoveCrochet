BEGIN;

-- Made-to-order products are bought like ready-to-ship ones, at a fixed price per option,
-- but are made after the order, so their stock is never counted or used up.
ALTER TABLE public.catalog_product
    ADD COLUMN made_to_order boolean NOT NULL DEFAULT false,
    ADD COLUMN lead_days smallint CHECK (lead_days IS NULL OR lead_days BETWEEN 1 AND 180);

-- Products that only had a price range were made to order. They need options and prices before they can be bought.
UPDATE public.catalog_product p SET made_to_order = true
WHERE p.custom_min IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.catalog_variant v WHERE v.product_slug = p.slug AND v.active);

COMMIT;
