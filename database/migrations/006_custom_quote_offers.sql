BEGIN;

ALTER TABLE public.custom_request
  ADD COLUMN quote_revision integer NOT NULL DEFAULT 0 CHECK (quote_revision >= 0);

CREATE TABLE public.custom_quote_offer (
  request_key uuid NOT NULL REFERENCES public.custom_request (request_key),
  revision integer NOT NULL CHECK (revision > 0),
  token_hash text NOT NULL UNIQUE CHECK (length(token_hash) = 64),
  price integer NOT NULL CHECK (price > 0),
  completion_date date NOT NULL,
  terms text NOT NULL CHECK (length(terms) BETWEEN 1 AND 1500),
  issued_by uuid NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_at timestamptz,
  PRIMARY KEY (request_key, revision)
);

ALTER TABLE public.custom_quote_offer ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.custom_quote_offer FROM PUBLIC, anon, authenticated;

COMMIT;
