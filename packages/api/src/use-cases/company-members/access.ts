import type {
  CompaniesRepository,
  EditableCompany,
} from "../../services/companies/types";
import type {
  CompanyMemberRole,
  CompanyMembersRepository,
} from "../../services/company-members/types";
import { ForbiddenError, NotFoundError } from "../errors";

export const findListedCompanyOrThrow = async (
  companiesRepository: CompaniesRepository,
  slug: string,
): Promise<EditableCompany> => {
  const company = await companiesRepository.findListedBySlug(slug);
  if (!company) throw new NotFoundError("Company not found.");
  return company;
};

/**
 * The company and the session user's role in it. Throws `ForbiddenError`
 * when they are not a member, or not the owner when `ownerOnly`.
 */
export const requireMembership = async (
  {
    companiesRepository,
    companyMembersRepository,
  }: {
    companiesRepository: CompaniesRepository;
    companyMembersRepository: CompanyMembersRepository;
  },
  {
    userId,
    slug,
    ownerOnly = false,
  }: {
    userId: string;
    slug: string;
    ownerOnly?: boolean;
  },
): Promise<{ company: EditableCompany; role: CompanyMemberRole }> => {
  const company = await findListedCompanyOrThrow(companiesRepository, slug);
  const role = await companyMembersRepository.getRole(company.id, userId);

  if (!role) {
    throw new ForbiddenError("You are not a member of this company.");
  }

  if (ownerOnly && role !== "owner") {
    throw new ForbiddenError("Only the company's owner can do this.");
  }

  return { company, role };
};
