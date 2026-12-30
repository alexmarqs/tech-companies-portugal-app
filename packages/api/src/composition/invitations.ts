import { createCompanyInvitationsUseCases } from "../use-cases/company-invitations/company-invitations";
import { mailService } from "./mail";
import { rateLimitService } from "./rate-limit";
import {
  companiesRepository,
  companyInvitationsRepository,
  companyMembersRepository,
  usersRepository,
} from "./shared";

export const companyInvitationsUseCases = createCompanyInvitationsUseCases({
  companiesRepository,
  companyMembersRepository,
  companyInvitationsRepository,
  usersRepository,
  mailService,
  rateLimitService,
});
