import { z } from "@hono/zod-openapi";
import { UpdateCompanyFieldsSchema } from "../../company-fields";

const SlugSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const CompanySlugParamsSchema = z.object({ slug: SlugSchema });

export const CompanyMemberParamsSchema = z.object({
  slug: SlugSchema,
  userId: z.uuid(),
});

export const CompanyInvitationParamsSchema = z.object({
  slug: SlugSchema,
  invitationId: z.uuid(),
});

export const ClaimCompanyBodySchema = z.object({
  note: z.string().trim().max(1000).optional(),
});

export const ClaimResultSchema = z.object({
  status: z.enum(["approved", "pending", "rejected"]),
});

const MemberRoleSchema = z.enum(["owner", "editor"]);

export const EditableCompanySchema = z.object({
  slug: z.string(),
  name: z.string(),
  websiteUrl: z.string(),
  description: z.string(),
  careersUrl: z.string(),
  githubUrl: z.string(),
  instagramUrl: z.string(),
  facebookUrl: z.string(),
  categories: z.array(z.string()),
  locations: z.array(z.string()),
  logoUrl: z.string().nullable(),
  coverUrl: z.string().nullable(),
  /** The logo's main colour, `#rrggbb`; null when unknown or it has none. */
  brandColor: z.string().nullable(),
  updatedAt: z.string(),
});

export const CompanyForEditingSchema = z.object({
  role: MemberRoleSchema,
  company: EditableCompanySchema,
  /** Values the category and location pickers offer. */
  options: z.object({
    categories: z.array(z.string()),
    locations: z.array(z.string()),
  }),
});

export const UpdateCompanyBodySchema = UpdateCompanyFieldsSchema;

export const CompanyMemberSchema = z.object({
  userId: z.uuid(),
  role: MemberRoleSchema,
  email: z.string(),
  fullName: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  joinedAt: z.string(),
});

export const CompanyInvitationSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  expiresAt: z.string(),
  createdAt: z.string(),
});

export const CompanyTeamSchema = z.object({
  role: MemberRoleSchema,
  members: z.array(CompanyMemberSchema),
  invitations: z.array(CompanyInvitationSchema),
});

export const InviteEditorBodySchema = z.object({
  email: z.email().max(254),
});

export const TransferOwnershipBodySchema = z.object({
  userId: z.uuid(),
});

export const LeaveCompanyResultSchema = z.object({
  companyUnclaimed: z.boolean(),
});
