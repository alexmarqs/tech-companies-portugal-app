-- Public bucket for company logos: the ones found on Logo.dev (`<slug>.png`)
-- and the ones members upload (`members/<company id>.png`). It was first
-- created by hand, so this only adds it where it is missing. Only the service
-- role writes to it (it bypasses storage RLS): no policies for other roles.
insert into storage.buckets (id, name, public)
values ('company-logos', 'company-logos', true)
on conflict (id) do nothing;
