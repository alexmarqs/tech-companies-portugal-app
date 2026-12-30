import { describe, expect, it } from "vitest";
import { ConflictError, LimitReachedError, NotFoundError } from "../errors";
import {
  COMPANY_ID,
  OTHER_ID,
  createCompanyFakes,
} from "../testing/company-fakes";
import { createCompanyClaimsUseCases } from "./company-claims";

const setup = () => {
  const fakes = createCompanyFakes();
  return { ...fakes, useCases: createCompanyClaimsUseCases(fakes) };
};

const profile = (email: string) => ({
  id: OTHER_ID,
  email,
  full_name: null,
  avatar_url: null,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
});

describe("company claims use cases", () => {
  it("makes a user at the company's domain the owner at once", async () => {
    const {
      usersRepository,
      companyMembersRepository,
      companyClaimsRepository,
      catalogCacheService,
      useCases,
    } = setup();
    usersRepository.getVerifiedEmail.mockResolvedValue("ana@acme.pt");

    const result = await useCases.claimCompanyUseCase(OTHER_ID, "acme", {});

    expect(result).toEqual({ status: "approved" });
    expect(companyMembersRepository.setOwner).toHaveBeenCalledWith({
      companyId: COMPANY_ID,
      userId: OTHER_ID,
    });
    expect(
      companyClaimsRepository.deletePendingForCompany,
    ).toHaveBeenCalledWith(COMPANY_ID);
    expect(catalogCacheService.expireCatalog).toHaveBeenCalled();
    expect(companyClaimsRepository.create).not.toHaveBeenCalled();
  });

  it("promotes an editor when the company lost its owner", async () => {
    const { usersRepository, companyMembersRepository, useCases } = setup();
    usersRepository.getVerifiedEmail.mockResolvedValue("ana@acme.pt");
    companyMembersRepository.getRole.mockResolvedValue("editor");

    await expect(
      useCases.claimCompanyUseCase(OTHER_ID, "acme", {}),
    ).resolves.toEqual({ status: "approved" });
    expect(companyMembersRepository.setOwner).toHaveBeenCalledWith({
      companyId: COMPANY_ID,
      userId: OTHER_ID,
    });
  });

  it("ignores the profile email, which the user can edit", async () => {
    const { usersRepository, companyMembersRepository, useCases } = setup();
    usersRepository.getProfile.mockResolvedValue(profile("ana@acme.pt"));
    usersRepository.getVerifiedEmail.mockResolvedValue("ana@gmail.com");

    const result = await useCases.claimCompanyUseCase(OTHER_ID, "acme", {});

    expect(result).toEqual({ status: "pending" });
    expect(companyMembersRepository.setOwner).not.toHaveBeenCalled();
  });

  it("queues a user whose email is not confirmed", async () => {
    const { usersRepository, companyMembersRepository, useCases } = setup();
    usersRepository.getVerifiedEmail.mockResolvedValue(null);

    const result = await useCases.claimCompanyUseCase(OTHER_ID, "acme", {});

    expect(result).toEqual({ status: "pending" });
    expect(companyMembersRepository.setOwner).not.toHaveBeenCalled();
  });

  it("queues a webmail user for review, with their note", async () => {
    const { companyMembersRepository, companyClaimsRepository, useCases } =
      setup();

    const result = await useCases.claimCompanyUseCase(OTHER_ID, "acme", {
      note: "  I'm the CTO  ",
    });

    expect(result).toEqual({ status: "pending" });
    expect(companyMembersRepository.setOwner).not.toHaveBeenCalled();
    expect(companyClaimsRepository.create).toHaveBeenCalledWith({
      companyId: COMPANY_ID,
      userId: OTHER_ID,
      note: "I'm the CTO",
    });
  });

  it("returns the existing claim's state instead of a second one", async () => {
    const { companyClaimsRepository, useCases } = setup();
    companyClaimsRepository.find.mockResolvedValue({
      id: "claim-1",
      company_id: COMPANY_ID,
      user_id: OTHER_ID,
      note: null,
      status: "rejected",
      created_at: "2026-12-01T00:00:00.000Z",
    });

    await expect(
      useCases.claimCompanyUseCase(OTHER_ID, "acme", {}),
    ).resolves.toEqual({ status: "rejected" });
    expect(companyClaimsRepository.create).not.toHaveBeenCalled();
  });

  it("refuses a company that already has an owner", async () => {
    const { companyMembersRepository, useCases } = setup();
    companyMembersRepository.hasOwner.mockResolvedValue(true);

    await expect(
      useCases.claimCompanyUseCase(OTHER_ID, "acme", {}),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("is a no-op for the owner", async () => {
    const { companyMembersRepository, useCases } = setup();
    companyMembersRepository.getRole.mockResolvedValue("owner");

    await expect(
      useCases.claimCompanyUseCase(OTHER_ID, "acme", {}),
    ).resolves.toEqual({ status: "approved" });
    expect(companyMembersRepository.setOwner).not.toHaveBeenCalled();
  });

  it("throws NotFoundError for an unlisted company", async () => {
    const { useCases } = setup();

    await expect(
      useCases.claimCompanyUseCase(OTHER_ID, "nope", {}),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("reports a lost race for ownership as a conflict", async () => {
    const { usersRepository, companyMembersRepository, useCases } = setup();
    usersRepository.getVerifiedEmail.mockResolvedValue("ana@acme.pt");
    companyMembersRepository.setOwner.mockResolvedValue("conflict");

    await expect(
      useCases.claimCompanyUseCase(OTHER_ID, "acme", {}),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  const company = (slug: string) => ({ slug, name: slug, logo_url: null });
  const membership = (slug: string, role: "owner" | "editor") => ({
    role,
    created_at: "2026-12-01T00:00:00.000Z",
    member_count: 1,
    company: { id: slug, ...company(slug) },
  });
  const claim = (slug: string, status: "pending" | "rejected") => ({
    id: slug,
    status,
    created_at: "2026-12-01T00:00:00.000Z",
    company: company(slug),
  });

  it("refuses a sixth company, waiting claims included", async () => {
    const {
      usersRepository,
      companyMembersRepository,
      companyClaimsRepository,
      useCases,
    } = setup();
    // Not even at the company's own domain.
    usersRepository.getVerifiedEmail.mockResolvedValue("ana@acme.pt");
    companyMembersRepository.listMembershipsForUser.mockResolvedValue([
      membership("a", "owner"),
      membership("b", "owner"),
      membership("c", "owner"),
    ]);
    companyClaimsRepository.listForUser.mockResolvedValue([
      claim("d", "pending"),
      claim("e", "pending"),
    ]);

    await expect(
      useCases.claimCompanyUseCase(OTHER_ID, "acme", {}),
    ).rejects.toBeInstanceOf(LimitReachedError);
    expect(companyMembersRepository.setOwner).not.toHaveBeenCalled();
    expect(companyClaimsRepository.create).not.toHaveBeenCalled();
  });

  it("doesn't count companies they only edit, or rejected claims", async () => {
    const { companyMembersRepository, companyClaimsRepository, useCases } =
      setup();
    companyMembersRepository.listMembershipsForUser.mockResolvedValue([
      membership("a", "owner"),
      membership("b", "owner"),
      membership("c", "owner"),
      membership("d", "owner"),
      membership("e", "editor"),
    ]);
    companyClaimsRepository.listForUser.mockResolvedValue([
      claim("f", "rejected"),
    ]);

    await expect(
      useCases.claimCompanyUseCase(OTHER_ID, "acme", {}),
    ).resolves.toEqual({ status: "pending" });
  });
});
