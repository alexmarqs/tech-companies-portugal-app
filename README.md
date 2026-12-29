# Tech Companies in Portugal 🇵🇹

The main goal is to provide a better way to explore tech companies in Portugal.

![ci workflow](https://github.com/alexmarqs/tech-companies-portugal-app/actions/workflows/ci.yml/badge.svg)

## Features 🚀

- List of tech companies in Portugal grown from the open-source [tech-companies-in-portugal](https://github.com/marmelo/tech-companies-in-portugal) list and kept up by submissions
- Fast search capabilities
- Notifications
- SEO friendly
- Responsive design

## Tech stack 🧑‍💻

- [Next.js 16](https://nextjs.org/) and [React 19](https://react.dev/) - App framework
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS framework
- [TypeScript](https://www.typescriptlang.org/)
- [Shadcn UI](https://ui.shadcn.com) - UI components
- [Hono](https://hono.dev/) with [Zod OpenAPI](https://hono.dev/examples/zod-openapi) - Typed API: one set of Zod schemas validates requests and generates the OpenAPI spec
- [Scalar](https://scalar.com/) - Interactive API reference
- [openapi-fetch](https://openapi-ts.dev/openapi-fetch/) - Typed SDK, generated from the OpenAPI spec
- [TanStack Query](https://tanstack.com/query) - Server state in the browser
- [React Hook Form](https://react-hook-form.com/) with [Zod](https://zod.dev/) - Forms and validation
- [Vitest](https://vitest.dev/) - Unit testing
- [Playwright](https://playwright.dev/) - E2E testing
- [Nuqs](https://nuqs.47ng.com) - URL query state management (client and server support + some other cool features out of the box)
- [Plunk](https://useplunk.com/) - Email service
- [Turbo](https://turbo.build/) - Monorepo build system
- [Vercel](https://vercel.com/) - Hosting and CI/CD
- [PostHog](https://posthog.com/) - Analytics
- [Upstash](https://upstash.com/) - Redis for caching, low latency storage
- [Supabase](https://supabase.com/) - Auth, DB, Storage, Database migrations
- [React Email](https://react.email/) - Email components
- [Stripe Managed Payments](https://docs.stripe.com/payments/managed-payments) - Checkout for Featured placements
- [Web Push](https://developer.mozilla.org/en-US/docs/Web/API/Push_API) - Browser notifications, with a service worker and VAPID keys
- [Logo.dev](https://www.logo.dev/) and [sharp](https://sharp.pixelplumbing.com/) - Company logos, and the brand colour picked from each one
- [PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps) - Basic support for PWA
- [LLMs.txt](https://llmstxt.org/) - Support for the proposed standard that acts as a guide for large language models (LLMs)
- [Vercel Workflow](https://workflow-sdk.dev/) - Durable, resumable background jobs
- [Biome](https://biomejs.dev/) / [React Doctor](https://www.react-doctor.com/) - Formatting and linting
- [Postman](https://www.postman.com/) - API client for testing the API locally

## Project structure 🗂️

Turbo monorepo:

- `apps/web` - the Next.js site
- `packages/api` - Hono API mounted at `/api`: the public `/api/v1` (API keys, OpenAPI spec, reference at `/api-reference`) and the internal `/api/internal` used by the web app (session auth, typed client)
- `packages/core` - company domain logic: logos, brand colours, submission planning, cached companies accessor
- `packages/db` - Supabase clients, generated database types, migrations and typed queries
- `packages/workflows` - durable background jobs (`process-reviews` every three hours, `daily-maintenance` every day, `weekly-digest` on Mondays)
- `packages/email` - React Email templates and the Plunk email service
- `packages/sdk` - typed client for the public API, generated from its OpenAPI spec
- `packages/security` - API key generation, hashing and timing-safe comparison
- `packages/analytics` - PostHog wrapper
- `tooling/typescript` - shared TypeScript config

## Development 💻

Requires Node.js 22 (see `.nvmrc`). Environment variables live in `apps/web/.env.local`.

```bash
corepack enable pnpm
pnpm install
pnpm dev
```

To preview email templates on port 3002:

```bash
pnpm --filter @tech-companies-portugal/email email:dev
```

## Adding a company ➕

The first companies came from the [tech-companies-in-portugal](https://github.com/marmelo/tech-companies-in-portugal) list. To add a company that is missing from the directory, use **Submit a company** at `/submit`. A reviewer approves the submission before it appears in the directory. Applicants can pick or suggest cities and categories, with at least one of each.

On the pending `company_submissions` row in Supabase, `suggested_locations` and `suggested_categories` show values that were new when submitted. Edit the full `locations` and `categories` arrays to accept, rename or remove values before publishing. The suggestion columns keep the original input for reference. When mapping a legacy `other_location` to an existing city, add the final city to `locations` and clear `other_location`. Set `status` to `approved` once the row has the values that should go live.

Listed companies can be claimed by their teams. Owners can invite editors by email. The link expires after seven days and requires a signed-in account with the matching verified email.

## Featured placements

The directory has five paid Featured spots. Buyers can choose 30 or 90 days when both products are configured, and an extension uses the company’s existing spot. Public contact links default to `techcompaniesportugal@alexandremarques.io`. Set `NEXT_PUBLIC_CONTACT_EMAIL` to override the address.

New Featured checkouts use Stripe Managed Payments when Stripe is configured. Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_FEATURED_PRICE_ID`, and optionally `STRIPE_FEATURED_90_DAYS_PRICE_ID`. Use one-time, tax-inclusive EUR prices of €49.00 and €124.95. Use separate credentials and Price IDs for the sandbox and live account.

Apply the Stripe Featured payment database migration before enabling Stripe Checkout. Send `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`, and `refund.updated` to `/api/webhooks/stripe`. After signing in to the sandbox with `stripe login`, run `pnpm --filter @tech-companies-portugal/api payments:listen` to forward sandbox webhooks locally and use the listener's signing secret. Verify a paid checkout and both a partial and full refund in the sandbox. [Stripe Managed Payments setup](https://docs.stripe.com/payments/managed-payments/set-up)

New sales are unavailable until Stripe credentials, a signing secret and a 30-day price are configured.

## Database migrations 🗄️

Migrations live in `packages/db/supabase/migrations/`. Run the commands below from `packages/db`, or from the root with `pnpm --filter @tech-companies-portugal/db <script>`.

1. **Start the local stack.** It applies every migration to a local Postgres:

   ```bash
   pnpm run db:start
   ```

2. **Create a migration.** Write one by hand:

   ```bash
   pnpm run db:migration:new <name>
   ```

   Or, if you changed the schema in the dashboard, generate one from the difference:

   ```bash
   pnpm run db:diff <name>
   ```

   New tables in `public` need explicit `grant` statements for the roles that use them (usually `service_role`, plus `authenticated` if the browser reads them). They also need `alter table … enable row level security` and policies. Default privileges are revoked, so a missing grant fails with `42501`.

3. **Apply it locally and test.** Use `pnpm exec supabase migration up --local` to apply only the new migration. Use `pnpm exec supabase db reset --local` to rebuild the database from scratch; it wipes local data.

4. **Regenerate the TypeScript types.** They are written to `packages/db/src/types/database.types.ts`; don't edit that file by hand.

   ```bash
   pnpm exec supabase gen types typescript --local --schema public > src/types/database.types.ts
   ```

   To generate from the linked remote project, use `pnpm run db:types`.

5. **Push to the remote project** once the change is ready. Link it once, preview the push, then apply it:

   ```bash
   pnpm run db:link <project-ref>
   pnpm exec supabase db push --dry-run
   pnpm run db:push
   ```

   Push before deploying code that depends on the new schema.

Rules:

- Never edit a migration that has already been applied. Add a new one instead.
- `pnpm run db:migration:list` shows which migrations the remote has applied.

## How to contribute 🤝

No requirements, just open a pull request with your changes.
If you want to add a new feature, please open an issue first to discuss it.

## License 📄

This project is licensed under the [MIT License](LICENSE).
