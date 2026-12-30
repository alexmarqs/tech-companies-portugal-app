import {
  getAllCompanyWebsites,
  getListedCompanyById,
  getListedCompanyBySlug,
  setCompanyBrandColor,
  updateCompanyListing,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import { withAdapterError } from "../../lib/adapter-error";
import type { CompaniesRepository } from "./types";

const ADAPTER = "SupabaseCompaniesRepository";

export const createSupabaseCompaniesRepository = (): CompaniesRepository => ({
  findListedBySlug: (slug) =>
    withAdapterError(ADAPTER, "finding company", async () =>
      getListedCompanyBySlug(await createAdminClient(), slug),
    ),

  findListedById: (id) =>
    withAdapterError(ADAPTER, "finding company", async () =>
      getListedCompanyById(await createAdminClient(), id),
    ),

  listWebsites: () =>
    withAdapterError(ADAPTER, "listing company websites", async () =>
      getAllCompanyWebsites(await createAdminClient()),
    ),

  updateListing: (input) =>
    withAdapterError(ADAPTER, "updating company", async () =>
      updateCompanyListing(await createAdminClient(), input),
    ),

  setBrandColor: (input) =>
    withAdapterError(ADAPTER, "setting brand colour", async () =>
      setCompanyBrandColor(await createAdminClient(), input),
    ),
});
