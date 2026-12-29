import {
  removeMemberLogoFile,
  uploadMemberLogoFile,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import { withAdapterError } from "../../lib/adapter-error";
import type { CompanyLogoStorage } from "./types";

const ADAPTER = "SupabaseCompanyLogoStorage";

export const createSupabaseCompanyLogoStorage = (): CompanyLogoStorage => ({
  upload: (companyId, png) =>
    withAdapterError(ADAPTER, "uploading logo", async () =>
      uploadMemberLogoFile(await createAdminClient(), companyId, png),
    ),

  remove: (companyId) =>
    withAdapterError(ADAPTER, "removing logo", async () =>
      removeMemberLogoFile(await createAdminClient(), companyId),
    ),
});
