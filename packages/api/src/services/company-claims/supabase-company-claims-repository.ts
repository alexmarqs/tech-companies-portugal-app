import {
  deletePendingCompanyClaimsForCompany,
  getCompanyClaim,
  getCompanyClaimsByUser,
  insertCompanyClaim,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import { withAdapterError } from "../../lib/adapter-error";
import type { CompanyClaimsRepository } from "./types";

const ADAPTER = "SupabaseCompanyClaimsRepository";

export const createSupabaseCompanyClaimsRepository =
  (): CompanyClaimsRepository => ({
    find: (companyId, userId) =>
      withAdapterError(ADAPTER, "finding claim", async () =>
        getCompanyClaim(await createAdminClient(), { companyId, userId }),
      ),

    create: ({ companyId, userId, note }) =>
      withAdapterError(ADAPTER, "creating claim", async () =>
        insertCompanyClaim(await createAdminClient(), {
          company_id: companyId,
          user_id: userId,
          note,
        }),
      ),

    listForUser: (userId) =>
      withAdapterError(ADAPTER, "listing claims", async () =>
        getCompanyClaimsByUser(await createAdminClient(), userId),
      ),

    deletePendingForCompany: (companyId) =>
      withAdapterError(ADAPTER, "deleting pending claims", async () =>
        deletePendingCompanyClaimsForCompany(
          await createAdminClient(),
          companyId,
        ),
      ),
  });
