import { vi } from "vitest";
import type { CatalogCacheService } from "../../services/catalog-cache/types";
import type { CatalogService } from "../../services/catalog/types";
import type {
  CompaniesRepository,
  EditableCompany,
} from "../../services/companies/types";
import type { CompanyClaimsRepository } from "../../services/company-claims/types";
import type { CompanyCoverStorage } from "../../services/company-covers/types";
import type { CompanyInvitationsRepository } from "../../services/company-invitations/types";
import type { CompanyLogoStorage } from "../../services/company-logos/types";
import type { CompanyMembersRepository } from "../../services/company-members/types";
import type { CompanySubmissionsRepository } from "../../services/company-submissions/types";
import type { LogoImageService } from "../../services/logo-images/types";
import type { MailService } from "../../services/mail/types";
import type { UsersRepository } from "../../services/users/types";

// vi.fn fakes for the company ports, shared by the company use-case tests.
// Each test overrides what it needs with `mockResolvedValue`.

export const OWNER_ID = "11111111-1111-4111-8111-111111111111";
export const EDITOR_ID = "22222222-2222-4222-8222-222222222222";
export const OTHER_ID = "33333333-3333-4333-8333-333333333333";
export const INVITATION_ID = "55555555-5555-4555-8555-555555555555";
export const COMPANY_ID = "44444444-4444-4444-8444-444444444444";

export const company: EditableCompany = {
  id: COMPANY_ID,
  slug: "acme",
  name: "Acme",
  website_url: "https://acme.pt",
  description: "Payments.",
  careers_url: "",
  github_url: "",
  instagram_url: "",
  facebook_url: "",
  categories: ["FinTech 💳"],
  locations: ["Lisboa"],
  logo_url: null,
  cover_url: null,
  brand_color: null,
  is_featured: false,
  featured_until: null,
  updated_at: "2026-12-01T00:00:00.000Z",
};

export const createCompanyFakes = () => {
  const companiesRepository = {
    findListedBySlug: vi.fn<CompaniesRepository["findListedBySlug"]>(
      async (slug) => (slug === company.slug ? company : null),
    ),
    findListedById: vi.fn<CompaniesRepository["findListedById"]>(async (id) =>
      id === company.id ? company : null,
    ),
    listWebsites: vi.fn<CompaniesRepository["listWebsites"]>(async () => []),
    updateListing: vi.fn<CompaniesRepository["updateListing"]>(
      async ({ patch }) => ({ ...company, ...patch }),
    ),
    setBrandColor: vi.fn<CompaniesRepository["setBrandColor"]>(async () => {}),
  } satisfies CompaniesRepository;

  const companyCoverStorage = {
    upload: vi.fn<CompanyCoverStorage["upload"]>(
      async (companyId) => `https://storage.test/${companyId}/cover.png`,
    ),
    removeOthers: vi.fn<CompanyCoverStorage["removeOthers"]>(async () => {}),
    removeAllForCompany: vi.fn<CompanyCoverStorage["removeAllForCompany"]>(
      async () => {},
    ),
  } satisfies CompanyCoverStorage;

  const companyLogoStorage = {
    upload: vi.fn<CompanyLogoStorage["upload"]>(
      async (companyId) => `https://storage.test/members/${companyId}.png?v=1`,
    ),
    remove: vi.fn<CompanyLogoStorage["remove"]>(async () => {}),
  } satisfies CompanyLogoStorage;

  const logoImageService = {
    prepare: vi.fn<LogoImageService["prepare"]>(async () => ({
      png: new Uint8Array([1]),
      brandColor: "#ff0000",
    })),
  } satisfies LogoImageService;

  const companyMembersRepository = {
    getRole: vi.fn<CompanyMembersRepository["getRole"]>(async () => null),
    hasOwner: vi.fn<CompanyMembersRepository["hasOwner"]>(async () => false),
    setOwner: vi.fn<CompanyMembersRepository["setOwner"]>(async () => "set"),
    list: vi.fn<CompanyMembersRepository["list"]>(async () => []),
    listMembershipsForUser: vi.fn<
      CompanyMembersRepository["listMembershipsForUser"]
    >(async () => []),
    remove: vi.fn<CompanyMembersRepository["remove"]>(async () => true),
    removeAll: vi.fn<CompanyMembersRepository["removeAll"]>(async () => {}),
    transferOwnership: vi.fn<CompanyMembersRepository["transferOwnership"]>(
      async () => true,
    ),
  } satisfies CompanyMembersRepository;

  const companyClaimsRepository = {
    find: vi.fn<CompanyClaimsRepository["find"]>(async () => null),
    create: vi.fn<CompanyClaimsRepository["create"]>(async (claim) => ({
      id: "claim-1",
      company_id: claim.companyId,
      user_id: claim.userId,
      note: claim.note,
      status: "pending",
      created_at: "2026-12-01T00:00:00.000Z",
    })),
    listForUser: vi.fn<CompanyClaimsRepository["listForUser"]>(async () => []),
    deletePendingForCompany: vi.fn<
      CompanyClaimsRepository["deletePendingForCompany"]
    >(async () => {}),
  } satisfies CompanyClaimsRepository;

  const companyInvitationsRepository = {
    upsert: vi.fn<CompanyInvitationsRepository["upsert"]>(
      async (invitation) => ({
        id: INVITATION_ID,
        email: invitation.email,
        expires_at: invitation.expiresAt,
        created_at: "2026-12-01T00:00:00.000Z",
      }),
    ),
    listForCompany: vi.fn<CompanyInvitationsRepository["listForCompany"]>(
      async () => [],
    ),
    findById: vi.fn<CompanyInvitationsRepository["findById"]>(async () => null),
    accept: vi.fn<CompanyInvitationsRepository["accept"]>(async () => null),
    delete: vi.fn<CompanyInvitationsRepository["delete"]>(async () => true),
    deleteAllForCompany: vi.fn<
      CompanyInvitationsRepository["deleteAllForCompany"]
    >(async () => {}),
  } satisfies CompanyInvitationsRepository;

  const companySubmissionsRepository = {
    create: vi.fn<CompanySubmissionsRepository["create"]>(async () => ({
      id: "submission-1",
      createdAt: "2026-12-01T00:00:00.000Z",
    })),
    listForUser: vi.fn<CompanySubmissionsRepository["listForUser"]>(
      async () => [],
    ),
    hasOpenForDomain: vi.fn<CompanySubmissionsRepository["hasOpenForDomain"]>(
      async () => false,
    ),
  } satisfies CompanySubmissionsRepository;

  const usersRepository = {
    getProfile: vi.fn<UsersRepository["getProfile"]>(async (userId) => ({
      id: userId,
      email: "someone@gmail.com",
      full_name: "Someone",
      avatar_url: null,
      created_at: "2026-01-01T00:00:00.000Z",
      updated_at: "2026-01-01T00:00:00.000Z",
    })),
    getVerifiedEmail: vi.fn<UsersRepository["getVerifiedEmail"]>(
      async () => "someone@gmail.com",
    ),
    updateProfile: vi.fn<UsersRepository["updateProfile"]>(async () => {}),
    listNotificationSettings: vi.fn<
      UsersRepository["listNotificationSettings"]
    >(async () => []),
    upsertNotificationSetting:
      vi.fn<UsersRepository["upsertNotificationSetting"]>(),
    deleteUser: vi.fn<UsersRepository["deleteUser"]>(async () => {}),
  } satisfies UsersRepository;

  const catalogService = {
    listCompanies: vi.fn<CatalogService["listCompanies"]>(),
    findCompanyBySlug: vi.fn<CatalogService["findCompanyBySlug"]>(),
    listCategories: vi.fn<CatalogService["listCategories"]>(),
    listLocations: vi.fn<CatalogService["listLocations"]>(),
    listAllowedValues: vi.fn<CatalogService["listAllowedValues"]>(async () => ({
      categories: ["FinTech 💳", "Robotics 🤖"],
      locations: ["Lisboa", "Porto"],
    })),
  } satisfies CatalogService;

  const catalogCacheService = {
    expireCatalog: vi.fn<CatalogCacheService["expireCatalog"]>(async () => {}),
  } satisfies CatalogCacheService;

  const mailService = {
    sendCompanyInvitation: vi.fn<MailService["sendCompanyInvitation"]>(
      async () => {},
    ),
    sendCompanyFeatured: vi.fn<MailService["sendCompanyFeatured"]>(
      async () => {},
    ),
  } satisfies MailService;

  return {
    companiesRepository,
    companyMembersRepository,
    companyClaimsRepository,
    companyInvitationsRepository,
    companySubmissionsRepository,
    usersRepository,
    catalogService,
    catalogCacheService,
    companyCoverStorage,
    companyLogoStorage,
    logoImageService,
    mailService,
  };
};
