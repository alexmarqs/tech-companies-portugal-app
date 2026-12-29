import { describe, expect, it } from "vitest";
import { noopRateLimitService } from "../../services/ratelimit/noop-rate-limit-service";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  RateLimitedError,
} from "../errors";
import {
  COMPANY_ID,
  EDITOR_ID,
  INVITATION_ID,
  OTHER_ID,
  OWNER_ID,
  company,
  createCompanyFakes,
} from "../testing/company-fakes";
import { createCompanyInvitationsUseCases } from "./company-invitations";

const setup = (rateLimitService = noopRateLimitService) => {
  const fakes = createCompanyFakes();
  fakes.companyMembersRepository.getRole.mockImplementation(
    async (_companyId, userId) =>
      userId === OWNER_ID ? "owner" : userId === EDITOR_ID ? "editor" : null,
  );
  return {
    ...fakes,
    useCases: createCompanyInvitationsUseCases({ ...fakes, rateLimitService }),
  };
};

const invitation = (overrides: { expires_at?: string } = {}) => ({
  id: INVITATION_ID,
  company_id: COMPANY_ID,
  email: "new@acme.pt",
  invited_by: OWNER_ID,
  expires_at: new Date(Date.now() + 60_000).toISOString(),
  company: {
    slug: company.slug,
    name: company.name,
    logo_url: null,
    archived_at: null,
  },
  ...overrides,
});

describe("company invitations use cases", () => {
  it("emails a link using the existing invitation ID", async () => {
    const { companyInvitationsRepository, mailService, useCases } = setup();

    await useCases.inviteCompanyEditorUseCase(
      OWNER_ID,
      "acme",
      " New@Acme.PT ",
    );

    const stored = companyInvitationsRepository.upsert.mock.calls[0]?.[0];
    const mail = mailService.sendCompanyInvitation.mock.calls[0]?.[0];

    expect(stored?.email).toBe("new@acme.pt");
    expect(mail?.to).toBe("new@acme.pt");
    expect(mail?.acceptUrl).toMatch(new RegExp(`/invite/${INVITATION_ID}$`));
  });

  it("deletes the invitation when the email fails", async () => {
    const { companyInvitationsRepository, mailService, useCases } = setup();
    mailService.sendCompanyInvitation.mockRejectedValue(new Error("down"));

    await expect(
      useCases.inviteCompanyEditorUseCase(OWNER_ID, "acme", "new@acme.pt"),
    ).rejects.toThrow("down");
    expect(companyInvitationsRepository.delete).toHaveBeenCalledWith(
      COMPANY_ID,
      INVITATION_ID,
    );
  });

  it("stops an owner past the hourly quota, before anything is sent", async () => {
    const { companyInvitationsRepository, mailService, useCases } = setup({
      ...noopRateLimitService,
      limitInvitation: async () => ({ success: false }),
    });

    await expect(
      useCases.inviteCompanyEditorUseCase(OWNER_ID, "acme", "new@acme.pt"),
    ).rejects.toBeInstanceOf(RateLimitedError);
    expect(companyInvitationsRepository.upsert).not.toHaveBeenCalled();
    expect(mailService.sendCompanyInvitation).not.toHaveBeenCalled();
  });

  it("is for the owner only", async () => {
    const { useCases } = setup();

    await expect(
      useCases.inviteCompanyEditorUseCase(EDITOR_ID, "acme", "new@acme.pt"),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("refuses someone already on the team", async () => {
    const { companyMembersRepository, useCases } = setup();
    companyMembersRepository.list.mockResolvedValue([
      {
        company_id: COMPANY_ID,
        user_id: EDITOR_ID,
        role: "editor",
        invited_by: OWNER_ID,
        created_at: "2026-12-01T00:00:00.000Z",
        user: { email: "New@acme.pt", full_name: null, avatar_url: null },
      },
    ]);

    await expect(
      useCases.inviteCompanyEditorUseCase(OWNER_ID, "acme", "new@acme.pt"),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("caps pending invitations but still allows a resend", async () => {
    const { companyInvitationsRepository, useCases } = setup();
    companyInvitationsRepository.listForCompany.mockResolvedValue(
      Array.from({ length: 10 }, (_, index) => ({
        id: `i${index}`,
        email: `person${index}@acme.pt`,
        expires_at: "2026-12-20T00:00:00.000Z",
        created_at: "2026-12-01T00:00:00.000Z",
      })),
    );

    await expect(
      useCases.inviteCompanyEditorUseCase(OWNER_ID, "acme", "new@acme.pt"),
    ).rejects.toBeInstanceOf(ConflictError);
    await expect(
      useCases.inviteCompanyEditorUseCase(OWNER_ID, "acme", "person3@acme.pt"),
    ).resolves.toBeDefined();
  });

  it("shows a pending invitation only to the matching verified email", async () => {
    const { companyInvitationsRepository, useCases } = setup();
    companyInvitationsRepository.findById.mockResolvedValue(invitation());

    await expect(
      useCases.getCompanyInvitationUseCase(INVITATION_ID, null),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(companyInvitationsRepository.findById).not.toHaveBeenCalled();

    await expect(
      useCases.getCompanyInvitationUseCase(INVITATION_ID, "other@acme.pt"),
    ).rejects.toBeInstanceOf(NotFoundError);

    await expect(
      useCases.getCompanyInvitationUseCase(INVITATION_ID, "new@acme.pt"),
    ).resolves.toMatchObject({ company: { slug: "acme" } });

    companyInvitationsRepository.findById.mockResolvedValue(
      invitation({ expires_at: "2020-01-01T00:00:00.000Z" }),
    );
    await expect(
      useCases.getCompanyInvitationUseCase(INVITATION_ID, "new@acme.pt"),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("passes the verified recipient to the atomic acceptance operation", async () => {
    const { companyInvitationsRepository, useCases } = setup();

    await expect(
      useCases.acceptCompanyInvitationUseCase(OTHER_ID, INVITATION_ID, null),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(companyInvitationsRepository.accept).not.toHaveBeenCalled();

    await expect(
      useCases.acceptCompanyInvitationUseCase(
        OTHER_ID,
        INVITATION_ID,
        "other@acme.pt",
      ),
    ).rejects.toBeInstanceOf(NotFoundError);

    companyInvitationsRepository.accept.mockResolvedValue("acme");
    await expect(
      useCases.acceptCompanyInvitationUseCase(
        OTHER_ID,
        INVITATION_ID,
        "new@acme.pt",
      ),
    ).resolves.toEqual({ companySlug: "acme" });
    expect(companyInvitationsRepository.accept).toHaveBeenLastCalledWith({
      id: INVITATION_ID,
      userId: OTHER_ID,
      verifiedEmail: "new@acme.pt",
    });
  });
});
