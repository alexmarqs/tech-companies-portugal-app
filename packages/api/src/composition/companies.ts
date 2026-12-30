import { createSupabaseCompanyClaimsRepository } from "../services/company-claims/supabase-company-claims-repository";
import { createSupabaseCompanyCoverStorage } from "../services/company-covers/supabase-company-cover-storage";
import { createSupabaseCompanyLogoStorage } from "../services/company-logos/supabase-company-logo-storage";
import { createSharpLogoImageService } from "../services/logo-images/sharp-logo-image-service";
import { createCompaniesUseCases } from "../use-cases/companies/companies";
import { createCompanyClaimsUseCases } from "../use-cases/company-claims/company-claims";
import { createCompanyMembersUseCases } from "../use-cases/company-members/company-members";
import {
  catalogCacheService,
  catalogService,
  companiesRepository,
  companyInvitationsRepository,
  companyMembersRepository,
  usersRepository,
} from "./shared";

const companyClaimsRepository = createSupabaseCompanyClaimsRepository();
const companyCoverStorage = createSupabaseCompanyCoverStorage();
const companyLogoStorage = createSupabaseCompanyLogoStorage();
const logoImageService = createSharpLogoImageService();

export const companiesUseCases = createCompaniesUseCases({
  catalogService,
});

export const companyClaimsUseCases = createCompanyClaimsUseCases({
  companiesRepository,
  companyMembersRepository,
  companyClaimsRepository,
  usersRepository,
  catalogCacheService,
});

export const companyMembersUseCases = createCompanyMembersUseCases({
  companiesRepository,
  companyMembersRepository,
  companyInvitationsRepository,
  catalogService,
  catalogCacheService,
  companyCoverStorage,
  companyLogoStorage,
  logoImageService,
});
