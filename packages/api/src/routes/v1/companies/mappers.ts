import type { z } from "@hono/zod-openapi";
import {
  type Company,
  getCategoryList,
  normalizeText,
  toFilterSlug,
} from "@tech-companies-portugal/core";
import type { CompaniesUseCases } from "../../../use-cases/companies/types";
import type { EditableCompany } from "../../../use-cases/company-members/types";
import type { CompaniesResponseSchema, CompanyResponseSchema } from "./schemas";

type CompanyResponse = z.infer<typeof CompanyResponseSchema>;
type CompaniesResponse = z.infer<typeof CompaniesResponseSchema>;
type CompaniesPage = Awaited<
  ReturnType<CompaniesUseCases["listCompaniesUseCase"]>
>;

const toReference = (name: string) => ({
  slug: toFilterSlug(name),
  name: normalizeText(name),
});

const toCompany = (company: Company): CompanyResponse["data"] => ({
  slug: company.slug,
  name: company.name,
  description: company.description,
  websiteUrl: company.websiteUrl || undefined,
  careersUrl: company.careersUrl || undefined,
  githubUrl: company.githubUrl || undefined,
  instagramUrl: company.instagramUrl || undefined,
  facebookUrl: company.facebookUrl || undefined,
  coverUrl: company.coverUrl || undefined,
  categories: getCategoryList(company.categories).map(toReference),
  locations: company.locations.map(toReference),
});

export const toCompanyResponse = (company: Company): CompanyResponse => ({
  data: toCompany(company),
});

export const toCompaniesResponse = (
  page: CompaniesPage,
): CompaniesResponse => ({
  data: page.data.map(toCompany),
  meta: {
    total: page.meta.total,
    nextCursor: page.meta.nextCursor,
    updatedAt: page.meta.updatedAt ?? undefined,
  },
});

/** A listing as its member just saved it, in the public company shape. */
export const toUpdatedCompanyResponse = (
  company: EditableCompany,
): CompanyResponse => ({
  data: {
    slug: company.slug,
    name: company.name,
    description: company.description,
    websiteUrl: company.website_url || undefined,
    careersUrl: company.careers_url || undefined,
    githubUrl: company.github_url || undefined,
    instagramUrl: company.instagram_url || undefined,
    facebookUrl: company.facebook_url || undefined,
    coverUrl: company.cover_url || undefined,
    categories: company.categories.map(toReference),
    locations: company.locations.map(toReference),
  },
});
