BEGIN;

-- When a product was added, so the home page can show the newest pieces first.
-- Products that already exist all get the time this migration runs.
ALTER TABLE public.catalog_product
    ADD COLUMN created_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX catalog_product_newest ON public.catalog_product (created_at DESC, slug) WHERE status = 'published';

-- Home page choices made in the studio: the piece whose story is told, and the seasonal section.
CREATE TABLE public.home_setting (
    id boolean PRIMARY KEY DEFAULT true CHECK (id),
    story_slug text REFERENCES public.catalog_product (slug) ON UPDATE CASCADE ON DELETE SET NULL,
    season_enabled boolean NOT NULL DEFAULT false,
    season_title text NOT NULL DEFAULT '' CHECK (length(season_title) <= 80),
    season_message text NOT NULL DEFAULT '' CHECK (length(season_message) <= 240),
    season_slugs text[] NOT NULL DEFAULT '{}' CHECK (cardinality(season_slugs) <= 4),
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by uuid,
    CONSTRAINT home_setting_season CHECK (NOT season_enabled OR btrim(season_title) <> '')
);

INSERT INTO public.home_setting (id) VALUES (true);

ALTER TABLE public.home_setting ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.home_setting FROM PUBLIC, anon, authenticated;

-- People who asked to hear when new pieces are finished. Staff read the list in the studio.
CREATE TABLE public.newsletter_signup (
    email text PRIMARY KEY CHECK (length(email) BETWEEN 3 AND 254 AND email = lower(email)),
    created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.newsletter_signup ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.newsletter_signup FROM PUBLIC, anon, authenticated;

COMMIT;
