import {
  deleteCompanyMember,
  deleteCompanyMembers,
  getCompanyMemberRole,
  getCompanyMembers,
  getCompanyMembershipsForUser,
  hasCompanyOwner,
  insertCompanyMember,
  transferCompanyOwnership,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import { isUniqueViolation, withAdapterError } from "../../lib/adapter-error";
import type { CompanyMembersRepository } from "./types";

const ADAPTER = "SupabaseCompanyMembersRepository";

/** `transfer_company_ownership` raises P0002 when a role does not match. */
const isRoleMismatch = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  ["P0002", "22023"].includes(String((error as { code: unknown }).code));

export const createSupabaseCompanyMembersRepository =
  (): CompanyMembersRepository => ({
    getRole: (companyId, userId) =>
      withAdapterError(ADAPTER, "getting member role", async () =>
        getCompanyMemberRole(await createAdminClient(), { companyId, userId }),
      ),

    hasOwner: (companyId) =>
      withAdapterError(ADAPTER, "checking owner", async () =>
        hasCompanyOwner(await createAdminClient(), companyId),
      ),

    add: ({ companyId, userId, role, invitedBy }) =>
      withAdapterError(ADAPTER, "adding member", async () => {
        try {
          await insertCompanyMember(await createAdminClient(), {
            company_id: companyId,
            user_id: userId,
            role,
            invited_by: invitedBy,
          });
          return "added" as const;
        } catch (error) {
          if (isUniqueViolation(error)) return "conflict" as const;
          throw error;
        }
      }),

    list: (companyId) =>
      withAdapterError(ADAPTER, "listing members", async () =>
        getCompanyMembers(await createAdminClient(), companyId),
      ),

    listMembershipsForUser: (userId) =>
      withAdapterError(ADAPTER, "listing memberships", async () =>
        getCompanyMembershipsForUser(await createAdminClient(), userId),
      ),

    remove: (companyId, userId) =>
      withAdapterError(ADAPTER, "removing member", async () =>
        deleteCompanyMember(await createAdminClient(), { companyId, userId }),
      ),

    removeAll: (companyId) =>
      withAdapterError(ADAPTER, "removing members", async () =>
        deleteCompanyMembers(await createAdminClient(), companyId),
      ),

    transferOwnership: (input) =>
      withAdapterError(ADAPTER, "transferring ownership", async () => {
        try {
          await transferCompanyOwnership(await createAdminClient(), input);
          return true;
        } catch (error) {
          if (isRoleMismatch(error)) return false;
          throw error;
        }
      }),
  });
