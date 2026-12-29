import type { DbClient, Tables } from "../types";

export type CompanyInvitationRow = Tables<"company_invitations">;

/** What the owner sees in the team list. */
export type CompanyInvitationSummary = Pick<
  CompanyInvitationRow,
  "id" | "email" | "expires_at" | "created_at"
>;

/** What `/invite/<uuid>` shows before the invitee accepts. */
export type CompanyInvitationWithCompany = Pick<
  CompanyInvitationRow,
  "id" | "company_id" | "email" | "expires_at" | "invited_by"
> & {
  company: {
    slug: string;
    name: string;
    logo_url: string | null;
    archived_at: string | null;
  };
};

/**
 * Replaces any invitation already sent to this email for the company (unique
 * on company + lower(email)), so "resend" issues a fresh link and expiry.
 * `email` must be lowercased by the caller (exact match, no `ilike`: `_` is a
 * wildcard there and common in addresses).
 */
export const upsertCompanyInvitation = async (
  supabase: DbClient,
  row: {
    company_id: string;
    email: string;
    invited_by: string;
    expires_at: string;
  },
): Promise<CompanyInvitationSummary> => {
  const { error: deleteError } = await supabase
    .from("company_invitations")
    .delete()
    .eq("company_id", row.company_id)
    .eq("email", row.email);

  if (deleteError) throw deleteError;

  const { data, error } = await supabase
    .from("company_invitations")
    .insert(row)
    .select("id, email, expires_at, created_at")
    .single();

  if (error) throw error;

  return data;
};

/** Unexpired invitations, newest first. */
export const getCompanyInvitations = async (
  supabase: DbClient,
  companyId: string,
): Promise<CompanyInvitationSummary[]> => {
  const { data, error } = await supabase
    .from("company_invitations")
    .select("id, email, expires_at, created_at")
    .eq("company_id", companyId)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data;
};

/** Null when no invitation has this ID (expiry is the caller's check). */
export const getCompanyInvitationById = async (
  supabase: DbClient,
  id: string,
): Promise<CompanyInvitationWithCompany | null> => {
  const { data, error } = await supabase
    .from("company_invitations")
    .select(
      "id, company_id, email, expires_at, invited_by, companies!inner(slug, name, logo_url, archived_at)",
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const { companies, ...invitation } = data;

  return { ...invitation, company: companies };
};

/** Grants membership and consumes the invitation in one database transaction. */
export const acceptCompanyInvitation = async (
  supabase: DbClient,
  {
    id,
    userId,
    verifiedEmail,
  }: { id: string; userId: string; verifiedEmail: string },
): Promise<string | null> => {
  const { data, error } = await supabase.rpc("accept_company_invitation", {
    p_invitation_id: id,
    p_user_id: userId,
    p_verified_email: verifiedEmail,
  });

  if (error) throw error;
  return data;
};

/** Scoped to the company, so an owner can only cancel their own invites. */
export const deleteCompanyInvitation = async (
  supabase: DbClient,
  { companyId, id }: { companyId: string; id: string },
): Promise<boolean> => {
  const { data, error } = await supabase
    .from("company_invitations")
    .delete()
    .eq("company_id", companyId)
    .eq("id", id)
    .select("id");

  if (error) throw error;

  return data.length > 0;
};

export const deleteCompanyInvitationsForCompany = async (
  supabase: DbClient,
  companyId: string,
): Promise<void> => {
  const { error } = await supabase
    .from("company_invitations")
    .delete()
    .eq("company_id", companyId);

  if (error) throw error;
};

/** Returns how many were removed. */
export const deleteExpiredCompanyInvitations = async (
  supabase: DbClient,
): Promise<number> => {
  const { data, error } = await supabase
    .from("company_invitations")
    .delete()
    .lte("expires_at", new Date().toISOString())
    .select("id");

  if (error) throw error;

  return data.length;
};
