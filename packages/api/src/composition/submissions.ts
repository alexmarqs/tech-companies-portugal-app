import { createSupabaseCompanySubmissionsRepository } from "../services/company-submissions/supabase-company-submissions-repository";
import { createCompanySubmissionsUseCases } from "../use-cases/company-submissions/company-submissions";
import { rateLimitService } from "./rate-limit";
import { catalogService, companiesRepository } from "./shared";

const companySubmissionsRepository =
  createSupabaseCompanySubmissionsRepository();

export const companySubmissionsUseCases = createCompanySubmissionsUseCases({
  companySubmissionsRepository,
  companiesRepository,
  catalogService,
  rateLimitService,
});
