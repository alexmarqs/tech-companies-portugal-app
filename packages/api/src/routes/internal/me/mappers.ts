import type { z } from "@hono/zod-openapi";
import type {
  NotificationSetting,
  UserProfile,
} from "../../../services/users/types";
import type { CompanyClaimSummary } from "../../../use-cases/company-claims/types";
import type { CompanyMembership } from "../../../use-cases/company-members/types";
import type {
  NotificationSettingSchema,
  UserCompaniesSchema,
  UserProfileSchema,
} from "./schemas";

export const toUserProfileResponse = (
  profile: UserProfile,
): z.infer<typeof UserProfileSchema> => ({
  id: profile.id,
  email: profile.email,
  full_name: profile.full_name ?? undefined,
  avatar_url: profile.avatar_url ?? undefined,
  created_at: profile.created_at,
  updated_at: profile.updated_at,
});

export const toNotificationSettingResponse = (
  setting: NotificationSetting,
): z.infer<typeof NotificationSettingSchema> => ({
  id: setting.id,
  user_id: setting.user_id,
  type: setting.type,
  channel: setting.channel,
  enabled: setting.enabled,
  created_at: setting.created_at,
  updated_at: setting.updated_at,
});

export const toUserCompaniesResponse = ({
  memberships,
  claims,
}: {
  memberships: CompanyMembership[];
  claims: CompanyClaimSummary[];
}): z.infer<typeof UserCompaniesSchema> => ({
  memberships: memberships.map((membership) => ({
    role: membership.role,
    joinedAt: membership.created_at,
    memberCount: membership.member_count,
    company: {
      slug: membership.company.slug,
      name: membership.company.name,
      logoUrl: membership.company.logo_url,
    },
  })),
  claims: claims.map((claim) => ({
    id: claim.id,
    status: claim.status,
    createdAt: claim.created_at,
    company: {
      slug: claim.company.slug,
      name: claim.company.name,
      logoUrl: claim.company.logo_url,
    },
  })),
});
