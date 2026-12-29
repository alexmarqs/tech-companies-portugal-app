import { APP_URL } from "@tech-companies-portugal/core";
import type { CompaniesRepository } from "../../services/companies/types";
import type {
  CompanyInvitationWithCompany,
  CompanyInvitationsRepository,
} from "../../services/company-invitations/types";
import type { CompanyMembersRepository } from "../../services/company-members/types";
import type { MailService } from "../../services/mail/types";
import type { RateLimitService } from "../../services/ratelimit/types";
import type { UsersRepository } from "../../services/users/types";
import { requireMembership } from "../company-members/access";
import { ConflictError, NotFoundError, RateLimitedError } from "../errors";
import type { CompanyInvitationsUseCases } from "./types";

const INVITATION_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Pending invitations per company. */
const MAX_PENDING_INVITATIONS = 10;
/** Owner and editors per company. */
const MAX_MEMBERS = 20;

const invalidInvitation = () =>
  new NotFoundError("This invitation is no longer valid.");

export const createCompanyInvitationsUseCases = ({
  companiesRepository,
  companyMembersRepository,
  companyInvitationsRepository,
  usersRepository,
  mailService,
  rateLimitService,
}: {
  companiesRepository: CompaniesRepository;
  companyMembersRepository: CompanyMembersRepository;
  companyInvitationsRepository: CompanyInvitationsRepository;
  usersRepository: UsersRepository;
  mailService: MailService;
  rateLimitService: RateLimitService;
}): CompanyInvitationsUseCases => {
  const repositories = { companiesRepository, companyMembersRepository };

  const findUsableInvitation = async (
    invitationId: string,
    verifiedEmail: string | null,
  ): Promise<CompanyInvitationWithCompany> => {
    if (!verifiedEmail) throw invalidInvitation();

    const invitation =
      await companyInvitationsRepository.findById(invitationId);

    if (
      !invitation ||
      invitation.email !== verifiedEmail ||
      Date.parse(invitation.expires_at) <= Date.now() ||
      invitation.company.archived_at !== null
    ) {
      throw invalidInvitation();
    }

    return invitation;
  };

  return {
    async inviteCompanyEditorUseCase(userId, slug, rawEmail) {
      const { company } = await requireMembership(repositories, {
        userId,
        slug,
        ownerOnly: true,
      });

      const email = rawEmail.trim().toLowerCase();

      const [members, invitations, inviter] = await Promise.all([
        companyMembersRepository.list(company.id),
        companyInvitationsRepository.listForCompany(company.id),
        usersRepository.getProfile(userId),
      ]);

      if (members.some((member) => member.user.email.toLowerCase() === email)) {
        throw new ConflictError("This person is already on the team.");
      }

      const isResend = invitations.some(
        (invitation) => invitation.email === email,
      );

      if (!isResend && invitations.length >= MAX_PENDING_INVITATIONS) {
        throw new ConflictError(
          `A company can have up to ${MAX_PENDING_INVITATIONS} pending invitations. Cancel one first.`,
        );
      }

      if (!isResend && members.length + invitations.length >= MAX_MEMBERS) {
        throw new ConflictError(
          `A company can have up to ${MAX_MEMBERS} members.`,
        );
      }

      // Each invitation, new or resent, emails an address the owner chose.
      const limit = await rateLimitService.limitInvitation(userId);
      if (limit && !limit.success) {
        throw new RateLimitedError(
          "Too many invitations sent. Please try again in an hour.",
        );
      }

      const invitation = await companyInvitationsRepository.upsert({
        companyId: company.id,
        email,
        invitedBy: userId,
        expiresAt: new Date(
          Date.now() + INVITATION_DAYS * DAY_MS,
        ).toISOString(),
      });

      try {
        await mailService.sendCompanyInvitation({
          to: email,
          companyName: company.name,
          inviterName: inviter.full_name?.trim() || inviter.email,
          acceptUrl: `${APP_URL}/invite/${invitation.id}`,
          expiresInDays: INVITATION_DAYS,
        });
      } catch (error) {
        // A link nobody received would only block a resend's cap.
        await companyInvitationsRepository.delete(company.id, invitation.id);
        throw error;
      }

      return invitation;
    },

    async cancelCompanyInvitationUseCase(userId, slug, invitationId) {
      const { company } = await requireMembership(repositories, {
        userId,
        slug,
        ownerOnly: true,
      });

      if (
        !(await companyInvitationsRepository.delete(company.id, invitationId))
      ) {
        throw new NotFoundError("Invitation not found.");
      }
    },

    async getCompanyInvitationUseCase(invitationId, verifiedEmail) {
      const invitation = await findUsableInvitation(
        invitationId,
        verifiedEmail,
      );

      return {
        email: invitation.email,
        expiresAt: invitation.expires_at,
        company: {
          slug: invitation.company.slug,
          name: invitation.company.name,
          logoUrl: invitation.company.logo_url,
        },
      };
    },

    async acceptCompanyInvitationUseCase(userId, invitationId, verifiedEmail) {
      if (!verifiedEmail) throw invalidInvitation();

      const companySlug = await companyInvitationsRepository.accept({
        id: invitationId,
        userId,
        verifiedEmail,
      });
      if (!companySlug) throw invalidInvitation();

      return { companySlug };
    },
  };
};
