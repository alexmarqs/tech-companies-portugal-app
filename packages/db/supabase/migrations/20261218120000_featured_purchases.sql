-- Paid "Featured" placement.
--
-- `companies.is_featured` stays the hand-picked, free tier (featured.ts and
-- direct edits). Paid placement is a one-time purchase of a number of days,
-- sold through the payment provider (Polar) to anyone, signed in or not. Its
-- order events land in `company_featured_purchases` and the API derives
-- `companies.featured_until` from them (paid purchases run back to back, in
-- the order they were placed). A company is featured while `is_featured` or
-- `featured_until > now()`.

-- ------------------------------------------------------------ companies

alter table "public"."companies"
  add column "featured_until" timestamp with time zone;

-- "How many paid featured companies are there right now?" (per category cap).
create index "companies_featured_until_idx"
  on "public"."companies" ("featured_until")
  where "featured_until" is not null;

-- ----------------------------------------------- company_featured_purchases

-- One row per provider order, kept as the provider last described it.
create table "public"."company_featured_purchases" (
  -- The provider's order id: webhook events upsert on it.
  "id" text primary key,
  "provider" text not null default 'polar',
  "company_id" uuid not null
    references "public"."companies" ("id") on delete cascade,
  -- The signed-in buyer, if any. Paying never changes who owns the company.
  "purchased_by" uuid
    references "public"."users" ("id") on delete set null,
  -- The provider's customer id (receipts and refunds live there).
  "customer_id" text,
  "status" text not null,
  -- Days of placement bought, fixed at purchase time.
  "days" integer not null,
  "placed_at" timestamp with time zone not null,
  -- The provider's own modification time of the order: an event older than
  -- what is stored is ignored, so out-of-order deliveries are harmless.
  "provider_modified_at" timestamp with time zone not null,
  "created_at" timestamp with time zone not null default now(),
  "updated_at" timestamp with time zone not null default now(),
  constraint "company_featured_purchases_provider_check"
    check ("provider" in ('polar', 'fake')),
  constraint "company_featured_purchases_status_check"
    check ("status" in ('paid', 'refunded')),
  constraint "company_featured_purchases_days_check"
    check ("days" > 0)
);

create index "company_featured_purchases_company_id_idx"
  on "public"."company_featured_purchases" ("company_id");

create trigger "company_featured_purchases_updated_at"
  before update on "public"."company_featured_purchases"
  for each row execute function public.handle_updated_at();

-- ---------------------------------------------------------------- access

alter table "public"."company_featured_purchases" enable row level security;

revoke all on table "public"."company_featured_purchases" from anon, authenticated;

grant select, insert, update, delete
  on table "public"."company_featured_purchases" to service_role;

create policy "Allow service role full access to featured purchases"
  on "public"."company_featured_purchases" as permissive for all
  to service_role using (true) with check (true);
