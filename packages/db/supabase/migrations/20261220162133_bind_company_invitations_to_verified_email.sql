alter table public.company_invitations drop column token_hash;

-- The server reads p_verified_email from Supabase Auth for p_user_id.
create function public.accept_company_invitation(
  p_invitation_id uuid,
  p_user_id uuid,
  p_verified_email text
)
returns text
language plpgsql
security invoker
set search_path to ''
as $function$
declare
  accepted_company_id uuid;
  accepted_company_slug text;
  accepted_inviter_id uuid;
begin
  delete from public.company_invitations as invitation
  using public.companies as company
  where invitation.id = p_invitation_id
    and invitation.email = p_verified_email
    and invitation.expires_at > statement_timestamp()
    and company.id = invitation.company_id
    and company.archived_at is null
    and exists (
      select 1
      from public.company_members as owner
      where owner.company_id = company.id and owner.role = 'owner'
    )
  returning invitation.company_id, company.slug, invitation.invited_by
  into accepted_company_id, accepted_company_slug, accepted_inviter_id;

  if not found then
    return null;
  end if;

  insert into public.company_members (company_id, user_id, role, invited_by)
  values (accepted_company_id, p_user_id, 'editor', accepted_inviter_id)
  on conflict (company_id, user_id) do nothing;

  return accepted_company_slug;
end;
$function$;

revoke all on function public.accept_company_invitation(uuid, uuid, text)
  from public, anon, authenticated;
grant execute on function public.accept_company_invitation(uuid, uuid, text)
  to service_role;
