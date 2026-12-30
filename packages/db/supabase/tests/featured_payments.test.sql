begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(10);

insert into public.companies (id, slug, name, categories) values
  ('20000000-0000-4000-8000-000000000001', 'feature-db-test-first', 'Feature DB Test 1', '{Feature DB Test}'),
  ('20000000-0000-4000-8000-000000000002', 'feature-db-test-second', 'Feature DB Test 2', '{Different sector}');

insert into public.companies (slug, name, categories, featured_until)
select 'feature-db-test-existing-' || n, 'Existing Feature DB Test ' || n,
  array['Existing sector ' || n], now() + interval '1 day'
from generate_series(1, 4) as n;

insert into public.company_featured_checkouts (id, company_id, provider, expires_at)
values (
  '20000000-0000-4000-8000-000000000003',
  '20000000-0000-4000-8000-000000000002',
  'fake',
  now() - interval '1 day'
);

select ok(
  not has_function_privilege(
    'authenticated',
    'public.apply_company_featured_order(text,uuid,text,text,timestamptz,timestamptz,integer,boolean,text,text,uuid)',
    'EXECUTE'
  ),
  'regular users cannot apply a payment'
);

select is(
  (select public.reserve_company_featured_checkout(
    'cks_test_featured_first', '20000000-0000-4000-8000-000000000001',
    'stripe', now() + interval '1 day', 5
  )),
  'reserved', 'an expired test reservation does not occupy a slot'
);

select is(
  (select public.reserve_company_featured_checkout(
    'cks_test_featured_second', '20000000-0000-4000-8000-000000000002',
    'stripe', now() + interval '1 day', 5
  )),
  'sold_out', 'the Stripe reservation holds the last slot across categories'
);

select is(
  (select public.reserve_company_featured_checkout(
    'cks_test_featured_extension', '20000000-0000-4000-8000-000000000001',
    'stripe', now() + interval '1 day', 5
  )),
  'reserved', 'a second checkout for the same company shares the slot'
);

select is(
  (select outcome from public.apply_company_featured_order(
    'feature_db_test_unreserved', '20000000-0000-4000-8000-000000000002', 'stripe', 'paid',
    now(), now(), 30, true, 'cks_test_featured_second'
  )),
  'unlinked', 'a new checkout cannot grant a placement without its reservation'
);

select is(
  (select featured_until from public.apply_company_featured_order(
    'feature_db_test_first', '20000000-0000-4000-8000-000000000001', 'stripe', 'paid',
    now(), now(), 30, true, 'cks_test_featured_first'
  )),
  now() + interval '720 hours', 'a payment starts a 30-day placement'
);

select is(
  (select featured_until from public.apply_company_featured_order(
    'feature_db_test_second', '20000000-0000-4000-8000-000000000001', 'stripe', 'paid',
    now() + interval '10 minutes', now(), 30, true, 'cks_test_featured_extension'
  )),
  now() + interval '1440 hours', 'a second payment extends the placement to 60 days'
);

select is(
  (select count(*) from public.company_featured_checkouts
   where company_id = '20000000-0000-4000-8000-000000000001'),
  0::bigint, 'a successful payment consumes its reservation'
);

select is(
  (select newly_paid from public.apply_company_featured_order(
    'feature_db_test_second', '20000000-0000-4000-8000-000000000001', 'stripe', 'paid',
    now() + interval '10 minutes', now(), 30, true, 'cks_test_featured_extension'
  )),
  false, 'a replay does not grant another placement or notify the owner again'
);

select is(
  (select featured_until from public.apply_company_featured_order(
    'feature_db_test_first', '20000000-0000-4000-8000-000000000001', 'stripe', 'refunded',
    now(), now() + interval '1 hour', 30, true, 'cks_test_featured_first'
  )),
  now() + interval '720 hours 10 minutes', 'a full refund leaves only the remaining purchase'
);

select * from finish();
rollback;
