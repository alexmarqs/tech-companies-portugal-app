import type { CompanyClaimSummary } from "../../services/company-claims/types";

export type { CompanyClaimSummary };

/**
 * `approved`: the user is the owner now. `pending`: waiting for review.
 * `rejected`: a reviewer said no (until the daily step deletes the claim).
 */
export type ClaimResult = { status: "approved" | "pending" | "rejected" };

export type CompanyClaimsUseCases = {
  /**
   * Approves at once when the user's email is at the company's website domain
   * (webmail never is), otherwise queues it for review. Throws
   * `NotFoundError` for an unlisted company and `ConflictError` when it
   * already has another owner.
   */
  claimCompanyUseCase: (
    userId: string,
    slug: string,
    input: { note?: string },
  ) => Promise<ClaimResult>;
  listUserClaimsUseCase: (userId: string) => Promise<CompanyClaimSummary[]>;
};
