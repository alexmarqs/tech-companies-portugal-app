import type {
  CompanyListingPatch,
  EditableCompany,
} from "../../services/companies/types";
import type { CompanyCoverFile } from "../../services/company-covers/types";
import type { CompanyInvitationSummary } from "../../services/company-invitations/types";
import type {
  CompanyMemberRole,
  CompanyMemberWithUser,
  CompanyMembership,
} from "../../services/company-members/types";

export type {
  CompanyInvitationSummary,
  CompanyListingPatch,
  CompanyMemberRole,
  CompanyMemberWithUser,
  CompanyMembership,
  EditableCompany,
};

/** What a member may send: categories/locations may be display names. */
export type CompanyListingInput = Omit<
  CompanyListingPatch,
  "logo_url" | "cover_url" | "categories" | "locations"
> & {
  /** A link to an image; "" removes the cover. */
  cover_url?: string;
  categories?: string[];
  locations?: string[];
};

export type CompanyTeam = {
  role: CompanyMemberRole;
  members: CompanyMemberWithUser[];
  /** Pending invitations; only the owner sees them. */
  invitations: CompanyInvitationSummary[];
};

export type CompanyMembersUseCases = {
  listUserCompaniesUseCase: (userId: string) => Promise<CompanyMembership[]>;
  /**
   * The listing, the user's role and the values the pickers offer. Throws
   * `ForbiddenError` for a non-member.
   */
  getCompanyForEditingUseCase: (
    userId: string,
    slug: string,
  ) => Promise<{
    company: EditableCompany;
    role: CompanyMemberRole;
    options: { categories: string[]; locations: string[] };
  }>;
  /** Any member. Name, website and slug are never editable. */
  updateCompanyListingUseCase: (
    userId: string,
    slug: string,
    input: CompanyListingInput,
  ) => Promise<EditableCompany>;
  /** Any member. Stores the image and makes it the listing's cover. */
  uploadCompanyCoverUseCase: (
    userId: string,
    slug: string,
    file: CompanyCoverFile,
  ) => Promise<EditableCompany>;
  /** Any member. Stores the logo and works out its brand colour. */
  uploadCompanyLogoUseCase: (
    userId: string,
    slug: string,
    image: Uint8Array,
  ) => Promise<EditableCompany>;
  /** Any member. The company then shows its first letter. */
  removeCompanyLogoUseCase: (
    userId: string,
    slug: string,
  ) => Promise<EditableCompany>;
  getCompanyTeamUseCase: (userId: string, slug: string) => Promise<CompanyTeam>;
  /** Owner only; not themselves (they leave or hand over instead). */
  removeCompanyMemberUseCase: (
    userId: string,
    slug: string,
    memberUserId: string,
  ) => Promise<void>;
  /**
   * An editor leaves alone. The owner leaving removes every member and
   * invitation: the company is unclaimed again.
   */
  leaveCompanyUseCase: (
    userId: string,
    slug: string,
  ) => Promise<{ companyUnclaimed: boolean }>;
  /** Owner only; the target must be an editor. The owner becomes an editor. */
  transferCompanyOwnershipUseCase: (
    userId: string,
    slug: string,
    toUserId: string,
  ) => Promise<void>;
};
