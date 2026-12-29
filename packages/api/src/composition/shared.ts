import { createNextCatalogCacheService } from "../services/catalog-cache/next-catalog-cache-service";
import { createCoreCatalogService } from "../services/catalog/core-catalog-service";
import { createSupabaseCompaniesRepository } from "../services/companies/supabase-companies-repository";
import { createSupabaseCompanyInvitationsRepository } from "../services/company-invitations/supabase-company-invitations-repository";
import { createSupabaseCompanyMembersRepository } from "../services/company-members/supabase-company-members-repository";
import { createSupabaseUsersRepository } from "../services/users/supabase-users-repository";

export const catalogService = createCoreCatalogService();
export const usersRepository = createSupabaseUsersRepository();
export const companiesRepository = createSupabaseCompaniesRepository();
export const companyMembersRepository =
  createSupabaseCompanyMembersRepository();
export const companyInvitationsRepository =
  createSupabaseCompanyInvitationsRepository();
export const catalogCacheService = createNextCatalogCacheService();
