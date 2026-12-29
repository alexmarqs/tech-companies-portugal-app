import { isEmailAtCompanyDomain } from "@tech-companies-portugal/core";
import type { CatalogCacheService } from "../../services/catalog-cache/types";
import type { CompaniesRepository } from "../../services/companies/types";
import type { CompanyClaimsRepository } from "../../services/company-claims/types";
import type { CompanyMembersRepository } from "../../services/company-members/types";
import type { UsersRepository } from "../../services/users/types";
import { findListedCompanyOrThrow } from "../company-members/access";
import { ConflictError, LimitReachedError } from "../errors";
import type { CompanyClaimsUseCases } from "./types";

/**
 * Companies one account may own, claims still waiting included. Being invited
 * as an editor doesn't count. A reviewer can go past it in the database.
 */
const MAX_COMPANIES_PER_USER = 5;

const alreadyClaimed = () =>
  new ConflictError(
    "This company is already claimed. Think that's wrong? Contact us.",
  );

export const createCompanyClaimsUseCases = ({
  companiesRepository,
  companyMembersRepository,
  companyClaimsRepository,
  usersRepository,
  catalogCacheService,
}: {
  companiesRepository: CompaniesRepository;
  companyMembersRepository: CompanyMembersRepository;
  companyClaimsRepository: CompanyClaimsRepository;
  usersRepository: UsersRepository;
  catalogCacheService: CatalogCacheService;
}): CompanyClaimsUseCases => ({
  async claimCompanyUseCase(userId, slug, { note }) {
    const company = await findListedCompanyOrThrow(companiesRepository, slug);

    const role = await companyMembersRepository.getRole(company.id, userId);
    if (role === "owner") return { status: "approved" };

    // Editors only exist while the company has an owner, so this also covers
    // an editor trying to claim it.
    if (await companyMembersRepository.hasOwner(company.id)) {
      throw alreadyClaimed();
    }

    const existing = await companyClaimsRepository.find(company.id, userId);
    if (existing) {
      return {
        status: existing.status === "rejected" ? "rejected" : "pending",
      };
    }

    const [memberships, claims] = await Promise.all([
      companyMembersRepository.listMembershipsForUser(userId),
      companyClaimsRepository.listForUser(userId),
    ]);
    const owned = memberships.filter((member) => member.role === "owner");
    const waiting = claims.filter((claim) => claim.status !== "rejected");
    if (owned.length + waiting.length >= MAX_COMPANIES_PER_USER) {
      throw new LimitReachedError(
        `You can own up to ${MAX_COMPANIES_PER_USER} companies, waiting claims included. Need more? Contact us.`,
      );
    }

    // From Supabase Auth, and confirmed: `users.email` is the user's to edit.
    const email = await usersRepository.getVerifiedEmail(userId);

    if (email && isEmailAtCompanyDomain(email, company.website_url)) {
      const added = await companyMembersRepository.add({
        companyId: company.id,
        userId,
        role: "owner",
        invitedBy: null,
      });

      // Someone else became the owner in between.
      if (added === "conflict") throw alreadyClaimed();

      await companyClaimsRepository.deletePendingForCompany(company.id);
      await catalogCacheService.expireCatalog();

      return { status: "approved" };
    }

    const trimmedNote = note?.trim();

    await companyClaimsRepository.create({
      companyId: company.id,
      userId,
      note: trimmedNote ? trimmedNote : null,
    });

    return { status: "pending" };
  },

  listUserClaimsUseCase(userId) {
    return companyClaimsRepository.listForUser(userId);
  },
});
