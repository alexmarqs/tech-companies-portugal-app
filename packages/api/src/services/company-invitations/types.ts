import type {
  CompanyInvitationSummary,
  CompanyInvitationWithCompany,
} from "@tech-companies-portugal/db/queries";

export type { CompanyInvitationSummary, CompanyInvitationWithCompany };

export type CompanyInvitationsRepository = {
  /** Replaces an earlier invitation to the same email for the company. */
  upsert: (invitation: {
    companyId: string;
    email: string;
    invitedBy: string;
    expiresAt: string;
  }) => Promise<CompanyInvitationSummary>;
  /** Unexpired, newest first. */
  listForCompany: (companyId: string) => Promise<CompanyInvitationSummary[]>;
  findById: (id: string) => Promise<CompanyInvitationWithCompany | null>;
  accept: (input: {
    id: string;
    userId: string;
    verifiedEmail: string;
  }) => Promise<string | null>;
  /** False when the company has no such invitation. */
  delete: (companyId: string, id: string) => Promise<boolean>;
  deleteAllForCompany: (companyId: string) => Promise<void>;
};
