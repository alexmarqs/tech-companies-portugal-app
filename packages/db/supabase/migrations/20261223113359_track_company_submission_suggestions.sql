alter table public.company_submissions
  add column suggested_categories text[] not null default '{}',
  add column suggested_locations text[] not null default '{}';

comment on column public.company_submissions.suggested_categories is
  'Categories absent from the directory when submitted. Edit categories to decide what is published.';

comment on column public.company_submissions.suggested_locations is
  'Locations absent from the directory when submitted. Edit locations to decide what is published.';
