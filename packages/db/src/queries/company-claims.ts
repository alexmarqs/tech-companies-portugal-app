import type { DbClient, Tables } from "../types";

export type CompanyClaimRow = Tables<"company_claims">;

export type CompanyClaimStatus = "pending" | "approved" | "rejected";

/** A claim as the claimant sees it, with the company it is for. */
export type CompanyClaimSummary = Pick<CompanyClaimRow, "id" | "created_at"> & {
  status: CompanyClaimStatus;
  company: { slug: string; name: string; logo_url: string | null };
};

/** The user's claim for this company, if any. */
export const getCompanyClaim = async (
  supabase: DbClient,
  { companyId, userId }: { companyId: string; userId: string },
): Promise<CompanyClaimRow | null> => {
  const { data, error } = await supabase
    .from("company_claims")
    .select("*")
    .eq("company_id", companyId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;

  return data;
};

/** Fails on a second claim by the same user (unique constraint). */
export const insertCompanyClaim = async (
  supabase: DbClient,
  row: { company_id: string; user_id: string; note: string | null },
): Promise<CompanyClaimRow> => {
  const { data, error } = await supabase
    .from("company_claims")
    .insert(row)
    .select("*")
    .single();

  if (error) throw error;

  return data;
};

/** Newest first. */
export const getCompanyClaimsByUser = async (
  supabase: DbClient,
  userId: string,
): Promise<CompanyClaimSummary[]> => {
  const { data, error } = await supabase
    .from("company_claims")
    .select("id, status, created_at, companies!inner(slug, name, logo_url)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data.map(({ companies, status, ...row }) => ({
    ...row,
    status: status as CompanyClaimStatus,
    company: companies,
  }));
};

/** Decided by a reviewer, oldest first. */
export const getDecidedCompanyClaims = async (
  supabase: DbClient,
): Promise<CompanyClaimRow[]> => {
  const { data, error } = await supabase
    .from("company_claims")
    .select("*")
    .neq("status", "pending")
    .order("created_at", { ascending: true });

  if (error) throw error;

  return data;
};

export const deleteCompanyClaim = async (
  supabase: DbClient,
  id: string,
): Promise<void> => {
  const { error } = await supabase.from("company_claims").delete().eq("id", id);

  if (error) throw error;
};

/** Once a company has an owner, other claims for it are moot. */
export const deletePendingCompanyClaimsForCompany = async (
  supabase: DbClient,
  companyId: string,
): Promise<void> => {
  const { error } = await supabase
    .from("company_claims")
    .delete()
    .eq("company_id", companyId)
    .eq("status", "pending");

  if (error) throw error;
};
