import type { z } from "@hono/zod-openapi";
import { toBrandColor } from "@tech-companies-portugal/core";
import type { ClaimResult } from "../../../use-cases/company-claims/types";
import type {
  CompanyInvitationSummary,
  CompanyMemberRole,
  CompanyMemberWithUser,
  CompanyTeam,
  EditableCompany,
} from "../../../use-cases/company-members/types";
import type {
  ClaimResultSchema,
  CompanyForEditingSchema,
  CompanyInvitationSchema,
  CompanyMemberSchema,
  CompanyTeamSchema,
  EditableCompanySchema,
  LeaveCompanyResultSchema,
} from "./schemas";

export const toClaimResultResponse = (
  result: ClaimResult,
): z.infer<typeof ClaimResultSchema> => ({ status: result.status });

export const toLeaveCompanyResultResponse = (result: {
  companyUnclaimed: boolean;
}): z.infer<typeof LeaveCompanyResultSchema> => ({
  companyUnclaimed: result.companyUnclaimed,
});

export const toEditableCompanyResponse = (
  company: EditableCompany,
): z.infer<typeof EditableCompanySchema> => ({
  slug: company.slug,
  name: company.name,
  websiteUrl: company.website_url,
  description: company.description,
  careersUrl: company.careers_url,
  githubUrl: company.github_url,
  instagramUrl: company.instagram_url,
  facebookUrl: company.facebook_url,
  categories: company.categories,
  locations: company.locations,
  logoUrl: company.logo_url,
  coverUrl: company.cover_url,
  brandColor: toBrandColor(company.brand_color) ?? null,
  updatedAt: company.updated_at,
});

export const toCompanyForEditingResponse = ({
  role,
  company,
  options,
}: {
  role: CompanyMemberRole;
  company: EditableCompany;
  options: { categories: string[]; locations: string[] };
}): z.infer<typeof CompanyForEditingSchema> => ({
  role,
  company: toEditableCompanyResponse(company),
  options: { categories: options.categories, locations: options.locations },
});

const toCompanyMemberResponse = (
  member: CompanyMemberWithUser,
): z.infer<typeof CompanyMemberSchema> => ({
  userId: member.user_id,
  role: member.role,
  email: member.user.email,
  fullName: member.user.full_name,
  avatarUrl: member.user.avatar_url,
  joinedAt: member.created_at,
});

export const toCompanyInvitationResponse = (
  invitation: CompanyInvitationSummary,
): z.infer<typeof CompanyInvitationSchema> => ({
  id: invitation.id,
  email: invitation.email,
  expiresAt: invitation.expires_at,
  createdAt: invitation.created_at,
});

export const toCompanyTeamResponse = (
  team: CompanyTeam,
): z.infer<typeof CompanyTeamSchema> => ({
  role: team.role,
  members: team.members.map(toCompanyMemberResponse),
  invitations: team.invitations.map(toCompanyInvitationResponse),
});
