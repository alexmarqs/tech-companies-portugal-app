import type { CompanySubmissionSummary } from "@tech-companies-portugal/db/queries";

export type { CompanySubmissionSummary };

export type NewCompanySubmission = {
  name: string;
  websiteUrl: string;
  websiteDomain: string;
  description: string;
  categories: string[];
  locations: string[];
  suggestedCategories: string[];
  suggestedLocations: string[];
  otherLocation: string | null;
  careersUrl: string;
  githubUrl: string;
  submitterEmail: string | null;
  submittedBy: string | null;
};

export type CompanySubmissionsRepository = {
  create: (
    submission: NewCompanySubmission,
  ) => Promise<{ id: string; createdAt: string }>;
  /** Newest first. */
  listForUser: (userId: string) => Promise<CompanySubmissionSummary[]>;
  /** A submission for this domain is pending or approved but not applied. */
  hasOpenForDomain: (websiteDomain: string) => Promise<boolean>;
};
