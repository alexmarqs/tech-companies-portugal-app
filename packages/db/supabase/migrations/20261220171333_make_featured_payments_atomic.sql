create table public.company_featured_checkouts (
  id uuid primary key,
  company_id uuid not null references public.companies (id) on delete cascade,
  provider text not null check (provider in ('polar', 'fake')),
  expires_at timestamptz not null
);

create index company_featured_checkouts_company_idx
  on public.company_featured_checkouts (company_id);
create index company_featured_checkouts_expiry_idx
  on public.company_featured_checkouts (provider, expires_at);

alter table public.company_featured_checkouts enable row level security;
revoke all on table public.company_featured_checkouts from anon, authenticated;
grant select, insert, delete on table public.company_featured_checkouts to service_role;
create policy "Allow service role access to featured checkouts"
  on public.company_featured_checkouts for all to service_role
  using (true) with check (true);

create function public.reserve_company_featured_checkout(
  p_checkout_id uuid,
  p_company_id uuid,
  p_provider text,
  p_expires_at timestamptz,
  p_category_limit integer
)
returns table (outcome text, full_categories text[])
language plpgsql
security invoker
set search_path to ''
as $function$
declare
  target public.companies%rowtype;
  blocked_categories text[];
begin
  -- All featured purchases and reservations share this transaction lock.
  -- A checkout can occupy several categories, so serialize the whole decision.
  perform pg_catalog.pg_advisory_xact_lock(502031, 1);

  select c.* into target
    from public.companies as c
    where c.id = p_company_id and c.archived_at is null;

  if not found or p_expires_at <= pg_catalog.clock_timestamp() then
    return query select 'unavailable'::text, array[]::text[];
    return;
  end if;

  if target.is_featured then
    return query select 'complimentary'::text, array[]::text[];
    return;
  end if;

  delete from public.company_featured_checkouts
    where provider = 'fake' and expires_at <= pg_catalog.clock_timestamp();

  if (target.featured_until is null or target.featured_until <= pg_catalog.clock_timestamp())
    and not exists (
      select 1 from public.company_featured_checkouts as checkout
      where checkout.company_id = target.id
    ) then
    select coalesce(array_agg(category order by category), array[]::text[])
      into blocked_categories
      from unnest(target.categories) as category
      where (
        select count(*)
        from public.companies as other
        where other.archived_at is null
          and other.id <> target.id
          and category = any(other.categories)
          and (
            other.featured_until > pg_catalog.clock_timestamp()
            or exists (
              select 1 from public.company_featured_checkouts as checkout
              where checkout.company_id = other.id
            )
          )
      ) >= p_category_limit;

    if cardinality(blocked_categories) > 0 then
      return query select 'sold_out'::text, blocked_categories;
      return;
    end if;
  end if;

  insert into public.company_featured_checkouts (id, company_id, provider, expires_at)
  values (p_checkout_id, p_company_id, p_provider, p_expires_at);

  return query select 'reserved'::text, array[]::text[];
end;
$function$;

create function public.apply_company_featured_order(
  p_order_id text,
  p_company_id uuid,
  p_provider text,
  p_status text,
  p_placed_at timestamptz,
  p_modified_at timestamptz,
  p_days integer,
  p_reservation_required boolean,
  p_checkout_id uuid default null,
  p_customer_id text default null,
  p_purchased_by uuid default null
)
returns table (outcome text, featured_until timestamptz, newly_paid boolean, purchased_by uuid)
language plpgsql
security invoker
set search_path to ''
as $function$
declare
  stored public.company_featured_purchases%rowtype;
  has_purchase boolean;
  buyer uuid;
  purchase record;
  placement_end timestamptz;
begin
  perform pg_catalog.pg_advisory_xact_lock(502031, 1);

  if not exists (select 1 from public.companies as c where c.id = p_company_id) then
    return query select 'unlinked'::text, null::timestamptz, false, null::uuid;
    return;
  end if;

  select o.* into stored
    from public.company_featured_purchases as o where o.id = p_order_id;
  has_purchase := found;

  if has_purchase and (stored.company_id <> p_company_id or stored.provider <> p_provider) then
    return query select 'unlinked'::text, null::timestamptz, false, null::uuid;
    return;
  end if;

  if has_purchase and (
    stored.provider_modified_at > p_modified_at
    or (stored.status = 'refunded' and p_status = 'paid')
  ) then
    return query select 'stale'::text, null::timestamptz, false, null::uuid;
    return;
  end if;

  -- Once a payment has been recorded, its later events only need the order.
  -- Older checkouts created before reservations carry no reservation marker.
  if not has_purchase and p_reservation_required then
    delete from public.company_featured_checkouts as checkout
      where checkout.id = p_checkout_id
        and checkout.company_id = p_company_id
        and checkout.provider = p_provider
        and (checkout.provider <> 'fake' or checkout.expires_at > pg_catalog.clock_timestamp());

    if not found then
      return query select 'unlinked'::text, null::timestamptz, false, null::uuid;
      return;
    end if;
  end if;

  select u.id into buyer from public.users as u
    where u.id = coalesce(stored.purchased_by, p_purchased_by);

  insert into public.company_featured_purchases as o
    (id, company_id, provider, status, placed_at, provider_modified_at, days, customer_id, purchased_by)
  values
    (p_order_id, p_company_id, p_provider, p_status, p_placed_at, p_modified_at,
     coalesce(stored.days, p_days), p_customer_id, buyer)
  on conflict (id) do update set
    status = excluded.status,
    customer_id = excluded.customer_id,
    provider_modified_at = excluded.provider_modified_at,
    purchased_by = excluded.purchased_by;

  for purchase in
    select o.placed_at, o.days
    from public.company_featured_purchases as o
    where o.company_id = p_company_id and o.status = 'paid'
    order by o.placed_at, o.id
  loop
    placement_end := greatest(placement_end, purchase.placed_at)
      + purchase.days * interval '24 hours';
  end loop;

  update public.companies as c
    set featured_until = placement_end where c.id = p_company_id;

  return query select 'applied'::text, placement_end,
    p_status = 'paid' and (not has_purchase or stored.status <> 'paid'), buyer;
end;
$function$;

revoke all on function public.reserve_company_featured_checkout(uuid, uuid, text, timestamptz, integer)
  from public, anon, authenticated;
grant execute on function public.reserve_company_featured_checkout(uuid, uuid, text, timestamptz, integer)
  to service_role;
revoke all on function public.apply_company_featured_order(text, uuid, text, text, timestamptz, timestamptz, integer, boolean, uuid, text, uuid)
  from public, anon, authenticated;
grant execute on function public.apply_company_featured_order(text, uuid, text, text, timestamptz, timestamptz, integer, boolean, uuid, text, uuid)
  to service_role;
