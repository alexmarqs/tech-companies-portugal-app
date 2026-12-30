-- `users.email` is a copy of the Auth email, written once by
-- `handle_new_user`. A signed-in user could change it on their own row (or
-- delete the row and insert it again with another address), and so pass for
-- someone at a company's domain.
--
-- The app reads and writes this table through the API with the service
-- role, so `authenticated` keeps only what a browser could fairly do to its
-- own row: read it, and change the name and avatar. Ownership decisions read
-- the confirmed email from Supabase Auth (`getVerifiedAuthEmail`).
revoke insert, update, delete, truncate, references, trigger
  on table public.users from authenticated;

grant update (full_name, avatar_url) on table public.users to authenticated;
