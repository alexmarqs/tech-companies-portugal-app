import { describe, expect, it, vi } from "vitest";
import { ForbiddenError, ValidationError } from "../errors";
import {
  COMPANY_ID,
  EDITOR_ID,
  OTHER_ID,
  OWNER_ID,
  company,
  createCompanyFakes,
} from "../testing/company-fakes";
import { createCompanyMembersUseCases } from "./company-members";

const setup = () => {
  const fakes = createCompanyFakes();
  fakes.companyMembersRepository.getRole.mockImplementation(
    async (_companyId, userId) =>
      userId === OWNER_ID ? "owner" : userId === EDITOR_ID ? "editor" : null,
  );
  return { ...fakes, useCases: createCompanyMembersUseCases(fakes) };
};

describe("company members use cases", () => {
  it("lets an editor update the listing with catalog names, then expires the cache", async () => {
    const { companiesRepository, catalogCacheService, useCases } = setup();

    await useCases.updateCompanyListingUseCase(EDITOR_ID, "acme", {
      description: "New text.",
      categories: ["robotics"],
      locations: ["porto", "Lisboa"],
    });

    expect(companiesRepository.updateListing).toHaveBeenCalledWith({
      id: COMPANY_ID,
      patch: {
        description: "New text.",
        categories: ["Robotics 🤖"],
        locations: ["Porto", "Lisboa"],
      },
      updatedBy: EDITOR_ID,
    });
    expect(catalogCacheService.expireCatalog).toHaveBeenCalled();
  });

  it("keeps undefined fields out of the patch", async () => {
    const { companiesRepository, useCases } = setup();

    await useCases.updateCompanyListingUseCase(OWNER_ID, "acme", {
      careers_url: "",
      description: undefined,
    });

    expect(companiesRepository.updateListing).toHaveBeenCalledWith(
      expect.objectContaining({ patch: { careers_url: "" } }),
    );
  });

  it("lets the website move within its domain only", async () => {
    const { companiesRepository, useCases } = setup();

    await useCases.updateCompanyListingUseCase(OWNER_ID, "acme", {
      website_url: "https://www.acme.pt/en",
    });
    expect(companiesRepository.updateListing).toHaveBeenCalledWith(
      expect.objectContaining({
        patch: { website_url: "https://www.acme.pt/en" },
      }),
    );

    companiesRepository.updateListing.mockClear();
    await expect(
      useCases.updateCompanyListingUseCase(OWNER_ID, "acme", {
        website_url: "https://other.pt",
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(companiesRepository.updateListing).not.toHaveBeenCalled();
  });

  it("stores an uploaded cover as what its bytes say, and refuses the rest", async () => {
    const { companiesRepository, companyCoverStorage, useCases } = setup();
    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 1, 2,
    ]);
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);

    // Declared as a PNG, stored as the WebP it is.
    await useCases.uploadCompanyCoverUseCase(EDITOR_ID, "acme", {
      image: webp,
      contentType: "image/png",
    });
    expect(companyCoverStorage.upload).toHaveBeenCalledWith(COMPANY_ID, {
      image: webp,
      contentType: "image/webp",
    });
    expect(companiesRepository.updateListing).toHaveBeenCalledWith(
      expect.objectContaining({
        patch: { cover_url: `https://storage.test/${COMPANY_ID}/cover.png` },
      }),
    );
    // The older files go only after the row has the new URL.
    expect(companyCoverStorage.removeOthers).toHaveBeenCalledWith(
      COMPANY_ID,
      `https://storage.test/${COMPANY_ID}/cover.png`,
    );
    expect(
      companyCoverStorage.removeOthers.mock.invocationCallOrder[0],
    ).toBeGreaterThan(
      companiesRepository.updateListing.mock.invocationCallOrder[0] ?? 0,
    );

    companyCoverStorage.upload.mockClear();
    // An SVG (or a script) labelled as a PNG.
    await expect(
      useCases.uploadCompanyCoverUseCase(EDITOR_ID, "acme", {
        image: new TextEncoder().encode("<svg onload=alert(1)>"),
        contentType: "image/png",
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    const tooLarge = new Uint8Array(2 * 1024 * 1024 + 1);
    tooLarge.set(png);
    await expect(
      useCases.uploadCompanyCoverUseCase(EDITOR_ID, "acme", {
        image: tooLarge,
        contentType: "image/png",
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      useCases.uploadCompanyCoverUseCase(OTHER_ID, "acme", {
        image: png,
        contentType: "image/png",
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(companyCoverStorage.upload).not.toHaveBeenCalled();
  });

  it("keeps a new cover link when the old file can't be removed", async () => {
    const { companyCoverStorage, catalogCacheService, useCases } = setup();
    companyCoverStorage.removeAllForCompany.mockRejectedValue(
      new Error("down"),
    );
    vi.spyOn(console, "error").mockImplementationOnce(() => {});

    const updated = await useCases.updateCompanyListingUseCase(
      OWNER_ID,
      "acme",
      { cover_url: "https://acme.pt/cover.png" },
    );

    expect(updated.cover_url).toBe("https://acme.pt/cover.png");
    expect(companyCoverStorage.removeAllForCompany).toHaveBeenCalled();
    expect(catalogCacheService.expireCatalog).toHaveBeenCalled();
  });

  it("stores an uploaded logo, then the colour picked from it", async () => {
    const {
      companiesRepository,
      companyLogoStorage,
      catalogCacheService,
      useCases,
    } = setup();
    const logoUrl = `https://storage.test/members/${COMPANY_ID}.png?v=1`;
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);

    const updated = await useCases.uploadCompanyLogoUseCase(
      EDITOR_ID,
      "acme",
      png,
    );

    // The prepared image, not the file that was sent.
    expect(companyLogoStorage.upload).toHaveBeenCalledWith(
      COMPANY_ID,
      new Uint8Array([1]),
    );
    expect(companiesRepository.updateListing).toHaveBeenCalledWith({
      id: COMPANY_ID,
      patch: { logo_url: logoUrl },
      updatedBy: EDITOR_ID,
    });
    // After the logo: changing the logo clears the colour in the database.
    expect(companiesRepository.setBrandColor).toHaveBeenCalledWith({
      id: COMPANY_ID,
      logoUrl,
      brandColor: "#ff0000",
    });
    expect(
      companiesRepository.setBrandColor.mock.invocationCallOrder[0],
    ).toBeGreaterThan(
      companiesRepository.updateListing.mock.invocationCallOrder[0] ?? 0,
    );
    expect(catalogCacheService.expireCatalog).toHaveBeenCalled();
    expect(updated).toMatchObject({
      logo_url: logoUrl,
      brand_color: "#ff0000",
    });
  });

  it("keeps the new logo when its colour can't be stored", async () => {
    const { companiesRepository, catalogCacheService, useCases } = setup();
    companiesRepository.setBrandColor.mockRejectedValue(new Error("down"));
    vi.spyOn(console, "error").mockImplementationOnce(() => {});

    const updated = await useCases.uploadCompanyLogoUseCase(
      OWNER_ID,
      "acme",
      new Uint8Array([0xff, 0xd8, 0xff]),
    );

    expect(updated.logo_url).toContain(COMPANY_ID);
    expect(updated.brand_color).toBeNull();
    expect(catalogCacheService.expireCatalog).toHaveBeenCalled();
  });

  it("refuses a logo from a non-member, or one it can't read", async () => {
    const { companyLogoStorage, logoImageService, useCases } = setup();
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff]);

    await expect(
      useCases.uploadCompanyLogoUseCase(OTHER_ID, "acme", jpeg),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      useCases.uploadCompanyLogoUseCase(
        OWNER_ID,
        "acme",
        new TextEncoder().encode("<svg onload=alert(1)>"),
      ),
    ).rejects.toBeInstanceOf(ValidationError);

    // Starts like a JPEG, but there is no image in it.
    logoImageService.prepare.mockResolvedValue(null);
    await expect(
      useCases.uploadCompanyLogoUseCase(OWNER_ID, "acme", jpeg),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(companyLogoStorage.upload).not.toHaveBeenCalled();
  });

  it("removes the logo, and its file only afterwards", async () => {
    const { companiesRepository, companyLogoStorage, useCases } = setup();
    companiesRepository.findListedBySlug.mockResolvedValue({
      ...company,
      logo_url: "https://storage.test/logo.png",
    });

    await expect(
      useCases.removeCompanyLogoUseCase(OTHER_ID, "acme"),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(companiesRepository.updateListing).not.toHaveBeenCalled();

    await useCases.removeCompanyLogoUseCase(OWNER_ID, "acme");
    expect(companiesRepository.updateListing).toHaveBeenCalledWith(
      expect.objectContaining({ patch: { logo_url: null } }),
    );
    expect(companyLogoStorage.remove).toHaveBeenCalledWith(COMPANY_ID);
    expect(
      companyLogoStorage.remove.mock.invocationCallOrder[0],
    ).toBeGreaterThan(
      companiesRepository.updateListing.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it("removes the stored file when the cover is cleared or linked", async () => {
    const { companiesRepository, companyCoverStorage, useCases } = setup();
    companiesRepository.findListedBySlug.mockImplementation(async () => ({
      ...(await companiesRepository.findListedById(COMPANY_ID))!,
      cover_url: "https://storage.test/old.png",
    }));

    await useCases.updateCompanyListingUseCase(OWNER_ID, "acme", {
      cover_url: "",
    });

    expect(companyCoverStorage.removeAllForCompany).toHaveBeenCalledWith(
      COMPANY_ID,
    );
    expect(companiesRepository.updateListing).toHaveBeenCalledWith(
      expect.objectContaining({ patch: { cover_url: null } }),
    );
  });

  it("forbids non-members from editing", async () => {
    const { companiesRepository, useCases } = setup();

    await expect(
      useCases.updateCompanyListingUseCase(OTHER_ID, "acme", {
        description: "Hijacked.",
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(companiesRepository.updateListing).not.toHaveBeenCalled();
  });

  it("shows invitations to the owner only", async () => {
    const { companyInvitationsRepository, useCases } = setup();

    await useCases.getCompanyTeamUseCase(EDITOR_ID, "acme");
    expect(companyInvitationsRepository.listForCompany).not.toHaveBeenCalled();

    await useCases.getCompanyTeamUseCase(OWNER_ID, "acme");
    expect(companyInvitationsRepository.listForCompany).toHaveBeenCalledWith(
      COMPANY_ID,
    );
  });

  it("only lets the owner remove members, never themselves", async () => {
    const { companyMembersRepository, useCases } = setup();

    await expect(
      useCases.removeCompanyMemberUseCase(EDITOR_ID, "acme", OWNER_ID),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      useCases.removeCompanyMemberUseCase(OWNER_ID, "acme", OWNER_ID),
    ).rejects.toBeInstanceOf(ValidationError);

    await useCases.removeCompanyMemberUseCase(OWNER_ID, "acme", EDITOR_ID);
    expect(companyMembersRepository.remove).toHaveBeenCalledWith(
      COMPANY_ID,
      EDITOR_ID,
    );
  });

  it("lets an editor leave alone", async () => {
    const { companyMembersRepository, useCases } = setup();

    await expect(
      useCases.leaveCompanyUseCase(EDITOR_ID, "acme"),
    ).resolves.toEqual({ companyUnclaimed: false });
    expect(companyMembersRepository.remove).toHaveBeenCalledWith(
      COMPANY_ID,
      EDITOR_ID,
    );
    expect(companyMembersRepository.removeAll).not.toHaveBeenCalled();
  });

  it("unclaims the company when the owner leaves", async () => {
    const {
      companyMembersRepository,
      companyInvitationsRepository,
      catalogCacheService,
      useCases,
    } = setup();

    await expect(
      useCases.leaveCompanyUseCase(OWNER_ID, "acme"),
    ).resolves.toEqual({ companyUnclaimed: true });
    expect(
      companyInvitationsRepository.deleteAllForCompany,
    ).toHaveBeenCalledWith(COMPANY_ID);
    expect(companyMembersRepository.removeAll).toHaveBeenCalledWith(COMPANY_ID);
    expect(catalogCacheService.expireCatalog).toHaveBeenCalled();
  });

  it("hands ownership to an editor only", async () => {
    const { companyMembersRepository, useCases } = setup();

    await useCases.transferCompanyOwnershipUseCase(OWNER_ID, "acme", EDITOR_ID);
    expect(companyMembersRepository.transferOwnership).toHaveBeenCalledWith({
      companyId: COMPANY_ID,
      fromUserId: OWNER_ID,
      toUserId: EDITOR_ID,
    });

    companyMembersRepository.transferOwnership.mockResolvedValue(false);
    await expect(
      useCases.transferCompanyOwnershipUseCase(OWNER_ID, "acme", OTHER_ID),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
