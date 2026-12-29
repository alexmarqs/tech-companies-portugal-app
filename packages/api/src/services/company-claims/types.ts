import type {
  CompanyClaimRow,
  CompanyClaimSummary,
} from "@tech-companies-portugal/db/queries";

export type { CompanyClaimRow, CompanyClaimSummary };

export type CompanyClaimsRepository = {
  find: (companyId: string, userId: string) => Promise<CompanyClaimRow | null>;
  create: (claim: {
    companyId: string;
    userId: string;
    note: string | null;
  }) => Promise<CompanyClaimRow>;
  /** Newest first. */
  listForUser: (userId: string) => Promise<CompanyClaimSummary[]>;
  /** Once a company has an owner, other pending claims for it are moot. */
  deletePendingForCompany: (companyId: string) => Promise<void>;
};
