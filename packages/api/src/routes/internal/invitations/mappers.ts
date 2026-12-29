import type { z } from "@hono/zod-openapi";
import type { CompanyInvitationDetails } from "../../../use-cases/company-invitations/types";
import type {
  AcceptedInvitationSchema,
  InvitationDetailsSchema,
} from "./schemas";

export const toInvitationDetailsResponse = (
  invitation: CompanyInvitationDetails,
): z.infer<typeof InvitationDetailsSchema> => ({
  email: invitation.email,
  expiresAt: invitation.expiresAt,
  company: {
    slug: invitation.company.slug,
    name: invitation.company.name,
    logoUrl: invitation.company.logoUrl,
  },
});

export const toAcceptedInvitationResponse = (accepted: {
  companySlug: string;
}): z.infer<typeof AcceptedInvitationSchema> => ({
  companySlug: accepted.companySlug,
});
