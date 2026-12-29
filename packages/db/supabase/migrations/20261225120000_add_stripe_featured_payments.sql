alter table public.company_featured_checkouts
  drop constraint company_featured_checkouts_provider_check,
  add constraint company_featured_checkouts_provider_check
    check (provider in ('polar', 'dodo', 'stripe', 'fake'));

alter table public.company_featured_purchases
  drop constraint company_featured_purchases_provider_check,
  add constraint company_featured_purchases_provider_check
    check (provider in ('polar', 'dodo', 'stripe', 'fake'));

-- Count reservations from both providers while existing Dodo checkouts settle.
create or replace function public.reserve_company_featured_checkout(
  p_checkout_id text,
  p_company_id uuid,
  p_provider text,
  p_expires_at timestamptz,
  p_spot_limit integer
)
returns text
language plpgsql
security invoker
set search_path to ''
as $function$
declare
  target public.companies%rowtype;
begin
  -- All featured purchases and reservations share this transaction lock.
  perform pg_catalog.pg_advisory_xact_lock(502031, 1);

  select c.* into target
    from public.companies as c
    where c.id = p_company_id and c.archived_at is null;

  if not found or p_expires_at <= pg_catalog.clock_timestamp() then
    return 'unavailable';
  end if;

  if target.is_featured then
    return 'complimentary';
  end if;

  delete from public.company_featured_checkouts
    where provider = 'fake' and expires_at <= pg_catalog.clock_timestamp();

  if (target.featured_until is null or target.featured_until <= pg_catalog.clock_timestamp())
    and not exists (
      select 1 from public.company_featured_checkouts as checkout
      where checkout.company_id = target.id
        and checkout.provider in ('dodo', 'stripe', 'fake')
    )
    and (
      select count(*)
      from public.companies as other
      where other.archived_at is null
        and other.id <> target.id
        and (
          other.featured_until > pg_catalog.clock_timestamp()
          or exists (
            select 1 from public.company_featured_checkouts as checkout
            where checkout.company_id = other.id
              and checkout.provider in ('dodo', 'stripe', 'fake')
          )
        )
    ) >= p_spot_limit then
    return 'sold_out';
  end if;

  insert into public.company_featured_checkouts (id, company_id, provider, expires_at)
  values (p_checkout_id, p_company_id, p_provider, p_expires_at);

  return 'reserved';
end;
$function$;

