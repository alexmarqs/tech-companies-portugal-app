import { z } from "@hono/zod-openapi";

export const InvitationParamsSchema = z.object({
  invitationId: z.uuidv4(),
});

export const InvitationDetailsSchema = z.object({
  email: z.string(),
  expiresAt: z.string(),
  company: z.object({
    slug: z.string(),
    name: z.string(),
    logoUrl: z.string().nullable(),
  }),
});

export const AcceptedInvitationSchema = z.object({
  companySlug: z.string(),
});
