BEGIN;

ALTER TABLE public.delivery_quote_request
  ADD COLUMN quote_revision integer NOT NULL DEFAULT 0 CHECK (quote_revision >= 0),
  ADD COLUMN accepted_revision integer,
  ADD COLUMN accepted_at timestamptz,
  ADD CONSTRAINT delivery_quote_acceptance CHECK (
    (accepted_revision IS NULL AND accepted_at IS NULL)
    OR (accepted_revision IS NOT NULL AND accepted_at IS NOT NULL
        AND accepted_revision = quote_revision AND accepted_revision > 0)
  );

CREATE TABLE public.delivery_quote_offer (
  request_key uuid NOT NULL REFERENCES public.delivery_quote_request (request_key),
  revision integer NOT NULL CHECK (revision > 0),
  token_hash text NOT NULL UNIQUE CHECK (length(token_hash) = 64),
  fee integer NOT NULL CHECK (fee >= 0),
  method text NOT NULL CHECK (method IN ('cargo', 'air')),
  timeframe text NOT NULL CHECK (length(timeframe) BETWEEN 1 AND 120),
  handoff text NOT NULL CHECK (handoff IN ('pickup', 'doorstep')),
  notes text NOT NULL CHECK (length(notes) <= 500),
  issued_by uuid NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  PRIMARY KEY (request_key, revision)
);

ALTER TABLE public.delivery_quote_offer ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.delivery_quote_offer FROM PUBLIC, anon, authenticated;

COMMIT;
