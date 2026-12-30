import {
  acceptCompanyInvitation,
  deleteCompanyInvitation,
  deleteCompanyInvitationsForCompany,
  getCompanyInvitationById,
  getCompanyInvitations,
  upsertCompanyInvitation,
} from "@tech-companies-portugal/db/queries";
import { createAdminClient } from "@tech-companies-portugal/db/server";
import { withAdapterError } from "../../lib/adapter-error";
import type { CompanyInvitationsRepository } from "./types";

const ADAPTER = "SupabaseCompanyInvitationsRepository";

export const createSupabaseCompanyInvitationsRepository =
  (): CompanyInvitationsRepository => ({
    upsert: ({ companyId, email, invitedBy, expiresAt }) =>
      withAdapterError(ADAPTER, "saving invitation", async () =>
        upsertCompanyInvitation(await createAdminClient(), {
          company_id: companyId,
          email,
          invited_by: invitedBy,
          expires_at: expiresAt,
        }),
      ),

    listForCompany: (companyId) =>
      withAdapterError(ADAPTER, "listing invitations", async () =>
        getCompanyInvitations(await createAdminClient(), companyId),
      ),

    findById: (id) =>
      withAdapterError(ADAPTER, "finding invitation", async () =>
        getCompanyInvitationById(await createAdminClient(), id),
      ),

    accept: (input) =>
      withAdapterError(ADAPTER, "accepting invitation", async () =>
        acceptCompanyInvitation(await createAdminClient(), input),
      ),

    delete: (companyId, id) =>
      withAdapterError(ADAPTER, "deleting invitation", async () =>
        deleteCompanyInvitation(await createAdminClient(), { companyId, id }),
      ),

    deleteAllForCompany: (companyId) =>
      withAdapterError(ADAPTER, "deleting invitations", async () =>
        deleteCompanyInvitationsForCompany(
          await createAdminClient(),
          companyId,
        ),
      ),
  });
