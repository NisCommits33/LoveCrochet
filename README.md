# loveCrochet

A premium handmade crochet brand website. The first local preview includes the catalog, stocked variants and a cart. Listings, prices, stock, and the generated homepage photo are illustrative.

## Local preview

```powershell
npm ci
npm run dev
```

Open the local URL printed by Next.js. Run `npm test` for cart tests and `npm run build` to check the production bundle.

The preview stores cart selections in the current browser. Admin tools, order stock holds, checkout, delivery quotes, custom requests, payments, fulfilment, and verified reviews are planned in the [implementation plan](docs/superpowers/plans/2026-12-09-storefront.md).

## PostgreSQL catalog

With no `DATABASE_URL`, the storefront uses sample listings. To connect a real catalog, apply [catalog migration 001](database/migrations/001_catalog.sql) to an empty PostgreSQL database through your database tool, then set `DATABASE_URL` in an untracked `.env.local` for local development or the server environment for deployment. Use a managed provider's verified TLS connection and keep credentials out of version control. Next.js loads catalog and cart inventory on the server. The application only reads published products and active variants, including active out-of-stock variants for display, and never substitutes sample data when a configured database fails.

Apply [home page migration 014](database/migrations/014_home_page.sql) to turn on the newest-pieces order, the studio's home page settings and newsletter sign-ups. Until it is applied, the home page still loads and leaves those parts out.

For Supabase, apply [catalog access migration 002](database/migrations/002_catalog_access.sql) after migration 001 and before adding product data. It closes catalog access for public API roles. A dedicated server database role will need its own permissions and RLS policies.

The storefront uses Supabase's official root CA to verify TLS for Supabase database and pooler hosts. Keep the hostname from the Connect dialog and percent-encode reserved characters in the database password. [Supabase database connection guide](https://supabase.com/docs/guides/database/connecting-to-postgres#ssl)

The first schema supports catalog prices in whole NPR and one cover image per product. Prices for checkout, live stock reservations, write permissions, admin forms, and a production database rollout are separate work. The preview stays excluded from indexing until launch.

## Supabase Auth

Set the Supabase project URL and publishable key using the variables in `.env.example`. Browser and server client factories are under `src/utils/supabase/`. Next.js Proxy refreshes cookies for page requests, and server routes must enforce authorization for any future private screens or mutations.

Supabase Auth does not configure the storefront's PostgreSQL connection. Catalog reads still use the server-only `DATABASE_URL` when set. The public storefront remains accessible to guests. [Supabase SSR setup](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs)

## Product admin

Use an existing Supabase Auth email and password account. Copy its **User UID** from **Authentication → Users** into `ADMIN_USER_IDS` in your untracked `.env.local` and restart the development server. Separate multiple approved user IDs with commas. Open `/admin/sign-in` and use that account's email and password. The server checks the authenticated user's ID before opening the admin or accepting changes.

The product editor supports drafts, saved-product previews, publishing, variant price and stock changes, custom price ranges, and unpublishing. For now, add an HTTPS cover photo URL and a text description. Direct file uploads require a storage bucket and access policy. Customer sign-in, orders, payments and reviews are outside this admin slice.

- [Business requirements](docs/BRD.md)
- [Product requirements](docs/PRD.md)
- [Software requirements](docs/SRS.md)
- [Competitor research](docs/COMPETITOR_ANALYSIS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Test plan](docs/TEST_PLAN.md)
- [Codex setup report](CODEX_SETUP_REPORT.md)

BMad Core Tools and Method live under .agents/skills. Launch Codex from this directory for project-level discovery. The approval gates for implementation are recorded in AGENTS.md.
