-- The main colour of a company's logo, worked out from the image (sync and
-- `script:backfill-brand-colors`). Tints the default header of its page.
-- 'none': looked at, nothing usable (a black, white or grey logo), so the
-- sync does not try again. Null: not looked at yet.
alter table public.companies
  add column brand_color text
  constraint companies_brand_color_check
    check (brand_color ~ '^#[0-9a-f]{6}$' or brand_color = 'none');

-- A new logo makes the stored colour stale: clear it, and the next sync works
-- it out again. Done here so every writer (sync, scripts, the API) gets it.
create function public.clear_brand_color_on_logo_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.logo_url is distinct from old.logo_url
     and new.brand_color is not distinct from old.brand_color then
    new.brand_color := null;
  end if;
  return new;
end;
$$;

revoke execute on function public.clear_brand_color_on_logo_change() from public, anon, authenticated;

create trigger companies_clear_brand_color
  before update on public.companies
  for each row
  execute function public.clear_brand_color_on_logo_change();
