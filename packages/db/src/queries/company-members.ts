import type { DbClient, Tables } from "../types";

export type CompanyMemberRole = "owner" | "editor";

export type CompanyMemberRow = Omit<Tables<"company_members">, "role"> & {
  role: CompanyMemberRole;
};

/** A member with what the team list shows about them. */
export type CompanyMemberWithUser = CompanyMemberRow & {
  user: { email: string; full_name: string | null; avatar_url: string | null };
};

/** A company the user belongs to, for "Your companies". */
export type CompanyMembership = {
  role: CompanyMemberRole;
  created_at: string;
  /** Everyone on the company's team, the user included. */
  member_count: number;
  company: {
    id: string;
    slug: string;
    name: string;
    logo_url: string | null;
  };
};

const toRole = (role: string) => role as CompanyMemberRole;

/** The user's role in the company, or null when they are not a member. */
export const getCompanyMemberRole = async (
  supabase: DbClient,
  { companyId, userId }: { companyId: string; userId: string },
): Promise<CompanyMemberRole | null> => {
  const { data, error } = await supabase
    .from("company_members")
    .select("role")
    .eq("company_id", companyId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;

  return data ? toRole(data.role) : null;
};

export const hasCompanyOwner = async (
  supabase: DbClient,
  companyId: string,
): Promise<boolean> => {
  const { count, error } = await supabase
    .from("company_members")
    .select("user_id", { count: "exact", head: true })
    .eq("company_id", companyId)
    .eq("role", "owner");

  if (error) throw error;

  return (count ?? 0) > 0;
};

/**
 * Fails on a second owner (`company_members_one_owner_idx`, code 23505) and
 * on an existing membership (primary key).
 */
export const insertCompanyMember = async (
  supabase: DbClient,
  row: {
    company_id: string;
    user_id: string;
    role: CompanyMemberRole;
    invited_by: string | null;
  },
): Promise<void> => {
  const { error } = await supabase.from("company_members").insert(row);

  if (error) throw error;
};

/**
 * Makes the user the company's owner in one statement: a new row, or their
 * editor row promoted. Fails on a second owner
 * (`company_members_one_owner_idx`, code 23505).
 */
export const setCompanyOwner = async (
  supabase: DbClient,
  { companyId, userId }: { companyId: string; userId: string },
): Promise<void> => {
  const { error } = await supabase.from("company_members").upsert(
    {
      company_id: companyId,
      user_id: userId,
      role: "owner",
      invited_by: null,
    },
    { onConflict: "company_id,user_id" },
  );

  if (error) throw error;
};

/** Owner first, then editors by join date. */
export const getCompanyMembers = async (
  supabase: DbClient,
  companyId: string,
): Promise<CompanyMemberWithUser[]> => {
  const { data, error } = await supabase
    .from("company_members")
    .select(
      "company_id, user_id, role, invited_by, created_at, users!company_members_user_id_fkey(email, full_name, avatar_url)",
    )
    .eq("company_id", companyId)
    .order("created_at", { ascending: true });

  if (error) throw error;

  return data
    .map(({ users, role, ...row }) => ({
      ...row,
      role: toRole(role),
      user: users,
    }))
    .sort((a, b) => Number(b.role === "owner") - Number(a.role === "owner"));
};

/** Listed companies only, by name. */
export const getCompanyMembershipsForUser = async (
  supabase: DbClient,
  userId: string,
): Promise<CompanyMembership[]> => {
  const { data, error } = await supabase
    .from("company_members")
    .select(
      "role, created_at, companies!inner(id, slug, name, logo_url, company_members(count))",
    )
    .eq("user_id", userId)
    .is("companies.archived_at", null);

  if (error) throw error;

  return data
    .map(
      ({ companies: { company_members, ...company }, role, created_at }) => ({
        role: toRole(role),
        created_at,
        member_count: company_members[0]?.count ?? 1,
        company,
      }),
    )
    .sort((a, b) => a.company.name.localeCompare(b.company.name, "en"));
};

/** True when a row was removed. */
export const deleteCompanyMember = async (
  supabase: DbClient,
  { companyId, userId }: { companyId: string; userId: string },
): Promise<boolean> => {
  const { data, error } = await supabase
    .from("company_members")
    .delete()
    .eq("company_id", companyId)
    .eq("user_id", userId)
    .select("user_id");

  if (error) throw error;

  return data.length > 0;
};

/** Everyone, owner included: the company goes back to unclaimed. */
export const deleteCompanyMembers = async (
  supabase: DbClient,
  companyId: string,
): Promise<void> => {
  const { error } = await supabase
    .from("company_members")
    .delete()
    .eq("company_id", companyId);

  if (error) throw error;
};

/**
 * Atomic owner ↔ editor swap (`transfer_company_ownership`). Raises when the
 * caller is not the owner or the target is not an editor.
 */
export const transferCompanyOwnership = async (
  supabase: DbClient,
  {
    companyId,
    fromUserId,
    toUserId,
  }: { companyId: string; fromUserId: string; toUserId: string },
): Promise<void> => {
  const { error } = await supabase.rpc("transfer_company_ownership", {
    p_company_id: companyId,
    p_from_user_id: fromUserId,
    p_to_user_id: toUserId,
  });

  if (error) throw error;
};
