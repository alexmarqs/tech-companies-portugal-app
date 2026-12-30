-- Public bucket for user avatars, one folder per user id. It was first created
-- by hand, so this only adds it where it is missing (local databases). Its
-- storage policies are in 20260315183248_remote_schema.sql.
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;
