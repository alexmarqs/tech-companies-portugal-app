import type { DbClient, Tables, TablesInsert } from "../types";

export type CompanySubmissionRow = Tables<"company_submissions">;

export type CompanySubmissionStatus = "pending" | "approved" | "rejected";

/** A submission as its submitter sees it ("Your submissions"). */
export type CompanySubmissionSummary = Pick<
  CompanySubmissionRow,
  "id" | "name" | "website_url" | "processed_at" | "created_at"
> & {
  status: CompanySubmissionStatus;
  /** Slug of the listed company, once it was added. */
  company_slug: string | null;
  /** The company is listed and has no owner yet. */
  company_claimable: boolean;
};

export const insertCompanySubmission = async (
  supabase: DbClient,
  row: TablesInsert<"company_submissions">,
): Promise<Pick<CompanySubmissionRow, "id" | "created_at">> => {
  const { data, error } = await supabase
    .from("company_submissions")
    .insert(row)
    .select("id, created_at")
    .single();

  if (error) throw error;

  return data;
};

/** Newest first. */
export const getCompanySubmissionsByUser = async (
  supabase: DbClient,
  userId: string,
): Promise<CompanySubmissionSummary[]> => {
  const { data, error } = await supabase
    .from("company_submissions")
    .select(
      "id, name, website_url, status, processed_at, created_at, companies(slug, archived_at, company_members(role))",
    )
    .eq("submitted_by", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data.map(({ companies, status, ...row }) => ({
    ...row,
    status: status as CompanySubmissionStatus,
    company_slug: companies?.slug ?? null,
    company_claimable:
      companies !== null &&
      companies.archived_at === null &&
      !companies.company_members.some((member) => member.role === "owner"),
  }));
};

/** True when a submission for this website domain is still waiting. */
export const hasUnprocessedSubmissionForDomain = async (
  supabase: DbClient,
  websiteDomain: string,
): Promise<boolean> => {
  const { count, error } = await supabase
    .from("company_submissions")
    .select("id", { count: "exact", head: true })
    .eq("website_domain", websiteDomain)
    .is("processed_at", null)
    .neq("status", "rejected");

  if (error) throw error;

  return (count ?? 0) > 0;
};

/** True when an applied submission already points at this company. */
export const hasSubmissionForCompany = async (
  supabase: DbClient,
  companyId: string,
): Promise<boolean> => {
  const { count, error } = await supabase
    .from("company_submissions")
    .select("id", { count: "exact", head: true })
    .eq("company_id", companyId);

  if (error) throw error;

  return (count ?? 0) > 0;
};

/** Decided by a reviewer and not yet applied, oldest first. */
export const getDecidedUnprocessedSubmissions = async (
  supabase: DbClient,
): Promise<CompanySubmissionRow[]> => {
  const { data, error } = await supabase
    .from("company_submissions")
    .select("*")
    .neq("status", "pending")
    .is("processed_at", null)
    .order("created_at", { ascending: true });

  if (error) throw error;

  return data;
};

/**
 * Marks a decided submission as applied. `status` may change from `approved`
 * to `rejected` when the company turned out to be listed already. False when
 * it was already marked (another run got there first): the caller then
 * leaves the counting and the email to that run.
 */
export const markCompanySubmissionProcessed = async (
  supabase: DbClient,
  id: string,
  {
    status,
    companyId,
  }: { status: "approved" | "rejected"; companyId: string | null },
): Promise<boolean> => {
  const { data, error } = await supabase
    .from("company_submissions")
    .update({
      status,
      company_id: companyId,
      processed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .is("processed_at", null)
    .select("id");

  if (error) throw error;

  return data.length > 0;
};
