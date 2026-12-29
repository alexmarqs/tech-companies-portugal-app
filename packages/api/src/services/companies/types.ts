import type {
  CompanyListingPatch,
  CompanyWebsite,
  EditableCompany,
} from "@tech-companies-portugal/db/queries";

export type { CompanyListingPatch, CompanyWebsite, EditableCompany };

/** Uncached company reads and member writes (the catalog is the cached read). */
export type CompaniesRepository = {
  /** Null when there is no listed company with this slug. */
  findListedBySlug: (slug: string) => Promise<EditableCompany | null>;
  /** Null when there is no listed company with this id. */
  findListedById: (id: string) => Promise<EditableCompany | null>;
  /** Every company, archived ones included, for domain checks. */
  listWebsites: () => Promise<CompanyWebsite[]>;
  updateListing: (input: {
    id: string;
    patch: CompanyListingPatch;
    updatedBy: string;
  }) => Promise<EditableCompany>;
  /** Ignored when the company's logo is no longer the one at `logoUrl`. */
  setBrandColor: (input: {
    id: string;
    logoUrl: string;
    brandColor: string;
  }) => Promise<void>;
};
