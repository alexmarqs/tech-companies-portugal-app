-- A header image for a company's page, set by its members: an uploaded file
-- (stored in the bucket below) or a link to an image hosted elsewhere.
alter table public.companies add column cover_url text;

-- Public bucket, one folder per company id. Only the API writes to it, with
-- the service role (which bypasses storage RLS), after checking membership;
-- so there are no insert/update/delete policies for other roles.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'company-covers',
  'company-covers',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;
