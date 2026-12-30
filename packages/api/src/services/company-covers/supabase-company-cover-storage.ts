import {
  removeCompanyCoverFiles,
  uploadCompanyCoverFile,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import { withAdapterError } from "../../lib/adapter-error";
import type { CompanyCoverStorage } from "./types";

const ADAPTER = "SupabaseCompanyCoverStorage";

/** Covers live in the public `company-covers` bucket, a folder per company. */
export const createSupabaseCompanyCoverStorage = (): CompanyCoverStorage => ({
  upload: (companyId, file) =>
    withAdapterError(ADAPTER, "uploading cover", async () =>
      uploadCompanyCoverFile(await createAdminClient(), companyId, file),
    ),

  removeOthers: (companyId, keepUrl) =>
    withAdapterError(ADAPTER, "removing older covers", async () =>
      removeCompanyCoverFiles(await createAdminClient(), companyId, {
        keepUrl,
      }),
    ),

  removeAllForCompany: (companyId) =>
    withAdapterError(ADAPTER, "removing covers", async () =>
      removeCompanyCoverFiles(await createAdminClient(), companyId),
    ),
});
