import type { CompanyInvitationSummary } from "../../services/company-invitations/types";

export type { CompanyInvitationSummary };

/** What `/invite/<uuid>` shows before accepting. */
export type CompanyInvitationDetails = {
  email: string;
  expiresAt: string;
  company: { slug: string; name: string; logoUrl: string | null };
};

export type CompanyInvitationsUseCases = {
  /**
   * Owner only. Emails a one-time link (7 days). Re-inviting the same email
   * replaces the previous link. Throws `ConflictError` past the caps and
   * `RateLimitedError` past the sender's hourly quota.
   */
  inviteCompanyEditorUseCase: (
    userId: string,
    slug: string,
    email: string,
  ) => Promise<CompanyInvitationSummary>;
  /** Owner only. */
  cancelCompanyInvitationUseCase: (
    userId: string,
    slug: string,
    invitationId: string,
  ) => Promise<void>;
  /** Requires a verified email matching the invitation. */
  getCompanyInvitationUseCase: (
    invitationId: string,
    verifiedEmail: string | null,
  ) => Promise<CompanyInvitationDetails>;
  /**
   * Makes the user an editor (a no-op for a member) and uses up the link.
   * Requires a verified email matching the invitation.
   */
  acceptCompanyInvitationUseCase: (
    userId: string,
    invitationId: string,
    verifiedEmail: string | null,
  ) => Promise<{ companySlug: string }>;
};
