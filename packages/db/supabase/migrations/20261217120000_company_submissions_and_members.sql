-- Company submissions, claims and members
-- (docs/superpowers/specs/2026-12-10-company-submissions-and-claims-design.md).
--
-- - `company_submissions`: companies proposed from the site or the API. A
--   reviewer (the maintainer, or an agent with database access) sets
--   `status`; the daily `sync-companies` workflow applies the decision and
--   sets `processed_at`. Rows are kept so users can see their submissions.
-- - `company_claims`: claims that need manual review (a claim whose email
--   domain matches the company's website never creates a row). Deleted once
--   processed: the outcome shows as a `company_members` row or nothing.
-- - `company_members`: who can edit which company, with a role. At most one
--   `owner` per company (partial unique index). A company "is claimed" when it
--   has an owner; the README sync never touches those rows.
-- - `company_invitations`: an owner invites editors by email. Only a hash of
--   the link's token is stored. Deleted when accepted, cancelled or expired.
-- - `companies.updated_by`: the member who last edited the listing.
--
-- Every table is service_role only: the web app reaches them through
-- `/api/internal`, workflows and reviewers through the admin client.

alter table "public"."companies"
  add column "updated_by" uuid references public.users(id) on delete set null;

-- ---------------------------------------------------------------- submissions

create table "public"."company_submissions" (
  "id" uuid primary key default gen_random_uuid(),
  "name" text not null,
  "website_url" text not null,
  "website_domain" text not null,
  "description" text not null,
  "categories" text[] not null,
  "locations" text[] not null default '{}',
  "other_location" text,
  "careers_url" text not null default '',
  "github_url" text not null default '',
  "submitter_email" text,
  "submitted_by" uuid references public.users(id) on delete set null,
  "status" text not null default 'pending',
  "company_id" uuid references public.companies(id) on delete set null,
  "processed_at" timestamp with time zone,
  "created_at" timestamp with time zone not null default timezone('utc'::text, now()),
  "updated_at" timestamp with time zone not null default timezone('utc'::text, now()),
  constraint "company_submissions_status_check"
    check (status in ('pending', 'approved', 'rejected')),
  constraint "company_submissions_name_check"
    check (char_length(btrim(name)) between 1 and 100),
  constraint "company_submissions_description_check"
    check (char_length(btrim(description)) between 1 and 500),
  constraint "company_submissions_website_domain_check"
    check (website_domain <> ''),
  constraint "company_submissions_categories_check"
    check (cardinality(categories) between 1 and 5),
  constraint "company_submissions_locations_check"
    check (cardinality(locations) <= 10),
  -- a location is required: an existing one, or a city for the reviewer
  constraint "company_submissions_location_given_check"
    check (cardinality(locations) > 0 or nullif(btrim(other_location), '') is not null),
  -- decided rows only: the daily step never handles a pending one
  constraint "company_submissions_processed_check"
    check (processed_at is null or status <> 'pending')
);

create index company_submissions_submitted_by_idx
  on public.company_submissions using btree (submitted_by);
create index company_submissions_unprocessed_idx
  on public.company_submissions using btree (status)
  where (processed_at is null);
create index company_submissions_domain_idx
  on public.company_submissions using btree (website_domain)
  where (processed_at is null);

create trigger handle_company_submissions_updated_at
  before update on public.company_submissions
  for each row execute function public.handle_updated_at();

-- ---------------------------------------------------------------- claims

create table "public"."company_claims" (
  "id" uuid primary key default gen_random_uuid(),
  "company_id" uuid not null references public.companies(id) on delete cascade,
  "user_id" uuid not null references public.users(id) on delete cascade,
  "note" text,
  "status" text not null default 'pending',
  "created_at" timestamp with time zone not null default timezone('utc'::text, now()),
  constraint "company_claims_status_check"
    check (status in ('pending', 'approved', 'rejected')),
  constraint "company_claims_note_check"
    check (note is null or char_length(note) <= 1000),
  constraint "company_claims_company_user_key" unique (company_id, user_id)
);

create index company_claims_user_id_idx
  on public.company_claims using btree (user_id);

-- ---------------------------------------------------------------- members

create table "public"."company_members" (
  "company_id" uuid not null references public.companies(id) on delete cascade,
  "user_id" uuid not null references public.users(id) on delete cascade,
  "role" text not null,
  "invited_by" uuid references public.users(id) on delete set null,
  "created_at" timestamp with time zone not null default timezone('utc'::text, now()),
  primary key (company_id, user_id),
  constraint "company_members_role_check" check (role in ('owner', 'editor'))
);

create index company_members_user_id_idx
  on public.company_members using btree (user_id);
create unique index company_members_one_owner_idx
  on public.company_members using btree (company_id)
  where (role = 'owner');

-- ---------------------------------------------------------------- invitations

create table "public"."company_invitations" (
  "id" uuid primary key default gen_random_uuid(),
  "company_id" uuid not null references public.companies(id) on delete cascade,
  "email" text not null,
  "token_hash" text not null,
  "invited_by" uuid not null references public.users(id) on delete cascade,
  "expires_at" timestamp with time zone not null,
  "created_at" timestamp with time zone not null default timezone('utc'::text, now()),
  constraint "company_invitations_token_hash_key" unique (token_hash),
  constraint "company_invitations_token_hash_check"
    check (token_hash ~ '^[0-9a-f]{64}$'),
  constraint "company_invitations_email_check"
    check (char_length(email) between 3 and 254)
);

create unique index company_invitations_company_email_idx
  on public.company_invitations using btree (company_id, lower(email));

-- ---------------------------------------------------------------- ownership

-- Hands a company to one of its editors in one transaction: the old owner
-- becomes an editor. supabase-js has no transactions, and the one-owner index
-- rejects any order of the two updates that briefly has two owners.
create or replace function public.transfer_company_ownership(
  p_company_id uuid,
  p_from_user_id uuid,
  p_to_user_id uuid
)
returns void
language plpgsql
security invoker
set search_path to ''
as $function$
begin
  if p_from_user_id = p_to_user_id then
    raise exception 'cannot transfer ownership to the current owner'
      using errcode = '22023';
  end if;

  update public.company_members
     set role = 'editor'
   where company_id = p_company_id
     and user_id = p_from_user_id
     and role = 'owner';

  if not found then
    raise exception 'not the owner of this company' using errcode = 'P0002';
  end if;

  update public.company_members
     set role = 'owner'
   where company_id = p_company_id
     and user_id = p_to_user_id
     and role = 'editor';

  if not found then
    raise exception 'not an editor of this company' using errcode = 'P0002';
  end if;
end;
$function$;

revoke all on function public.transfer_company_ownership(uuid, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.transfer_company_ownership(uuid, uuid, uuid)
  to service_role;

-- ---------------------------------------------------------------- access

alter table "public"."company_submissions" enable row level security;
alter table "public"."company_claims" enable row level security;
alter table "public"."company_members" enable row level security;
alter table "public"."company_invitations" enable row level security;

revoke all on table "public"."company_submissions" from anon, authenticated;
revoke all on table "public"."company_claims" from anon, authenticated;
revoke all on table "public"."company_members" from anon, authenticated;
revoke all on table "public"."company_invitations" from anon, authenticated;

grant select, insert, update, delete on table "public"."company_submissions" to service_role;
grant select, insert, update, delete on table "public"."company_claims" to service_role;
grant select, insert, update, delete on table "public"."company_members" to service_role;
grant select, insert, update, delete on table "public"."company_invitations" to service_role;

create policy "Allow service role full access to company submissions"
  on "public"."company_submissions" as permissive for all to service_role
  using (true) with check (true);
create policy "Allow service role full access to company claims"
  on "public"."company_claims" as permissive for all to service_role
  using (true) with check (true);
create policy "Allow service role full access to company members"
  on "public"."company_members" as permissive for all to service_role
  using (true) with check (true);
create policy "Allow service role full access to company invitations"
  on "public"."company_invitations" as permissive for all to service_role
  using (true) with check (true);
