import type { CompanySubmissionSummary } from "../../services/company-submissions/types";

export type { CompanySubmissionSummary };

/** What a visitor or an API client sends; shapes are checked by the route. */
export type SubmitCompanyInput = {
  name: string;
  websiteUrl: string;
  description: string;
  /** Stored names, display names or slugs of existing categories. */
  categories: string[];
  /** Stored names, display names or slugs of existing locations. */
  locations: string[];
  suggestedCategories?: string[];
  suggestedLocations?: string[];
  /** Legacy field for a single city suggestion. */
  otherLocation?: string;
  careersUrl?: string;
  githubUrl?: string;
  /** Optional: only used to say what happened to the submission. */
  submitterEmail?: string;
};

export type SubmittedCompany = {
  id: string;
  status: "pending";
  createdAt: string;
};

export type CompanySubmissionsUseCases = {
  /**
   * Throws `RateLimitedError` past the per-client quota, `ValidationError`
   * for unknown categories or locations, `ConflictError` when the company is
   * listed or already waiting for review.
   */
  submitCompanyUseCase: (
    input: SubmitCompanyInput,
    context: {
      /** The signed-in user or the API key's owner; null when anonymous. */
      submittedBy: string | null;
      /** Who the rate limit counts against: `ip:…` or `key:…`. */
      rateLimitKey: string;
    },
  ) => Promise<SubmittedCompany>;
  listUserSubmissionsUseCase: (
    userId: string,
  ) => Promise<CompanySubmissionSummary[]>;
};
