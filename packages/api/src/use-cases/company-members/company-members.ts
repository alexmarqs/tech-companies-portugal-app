import { toCompanyDomain } from "@tech-companies-portugal/core";
import type { CatalogCacheService } from "../../services/catalog-cache/types";
import type { CatalogService } from "../../services/catalog/types";
import type {
  CompaniesRepository,
  CompanyListingPatch,
} from "../../services/companies/types";
import type { CompanyCoverStorage } from "../../services/company-covers/types";
import type { CompanyInvitationsRepository } from "../../services/company-invitations/types";
import type { CompanyLogoStorage } from "../../services/company-logos/types";
import type { CompanyMembersRepository } from "../../services/company-members/types";
import type { LogoImageService } from "../../services/logo-images/types";
import { resolveCatalogValues } from "../catalog-values";
import { NotFoundError, ValidationError } from "../errors";
import { requireMembership } from "./access";
import type { CompanyMembersUseCases } from "./types";

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((byte, index) => bytes[offset + index] === byte);

/**
 * What the file really is, from its first bytes: the type a client declares
 * proves nothing. Null for anything but the three types we accept.
 */
const sniffImageType = (bytes: Uint8Array) => {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }
  // "RIFF" <size> "WEBP"
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return "image/webp";
  }
  return null;
};

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const unsupportedImage = () => {
  const message = "Use a JPEG, PNG or WebP image.";
  return new ValidationError(message, [
    { code: "unsupported_type", message, path: "file" },
  ]);
};

/** Checks an uploaded cover or logo and returns its real type. */
const checkImage = (image: Uint8Array) => {
  const contentType = sniffImageType(image);
  if (!contentType) throw unsupportedImage();

  if (image.byteLength > MAX_IMAGE_BYTES) {
    throw new ValidationError("The image is too large.", [
      { code: "too_large", message: "Use an image up to 2 MB.", path: "file" },
    ]);
  }
  return contentType;
};

export const createCompanyMembersUseCases = ({
  companiesRepository,
  companyMembersRepository,
  companyInvitationsRepository,
  catalogService,
  catalogCacheService,
  companyCoverStorage,
  companyLogoStorage,
  logoImageService,
}: {
  companiesRepository: CompaniesRepository;
  companyMembersRepository: CompanyMembersRepository;
  companyInvitationsRepository: CompanyInvitationsRepository;
  catalogService: CatalogService;
  catalogCacheService: CatalogCacheService;
  companyCoverStorage: CompanyCoverStorage;
  companyLogoStorage: CompanyLogoStorage;
  logoImageService: LogoImageService;
}): CompanyMembersUseCases => {
  const repositories = { companiesRepository, companyMembersRepository };

  return {
    listUserCompaniesUseCase(userId) {
      return companyMembersRepository.listMembershipsForUser(userId);
    },

    async getCompanyForEditingUseCase(userId, slug) {
      const [{ company, role }, options] = await Promise.all([
        requireMembership(repositories, { userId, slug }),
        catalogService.listAllowedValues(),
      ]);
      return { company, role, options };
    },

    async updateCompanyListingUseCase(userId, slug, input) {
      const { company } = await requireMembership(repositories, {
        userId,
        slug,
      });

      const { categories, locations, ...fields } = input;
      const patch: CompanyListingPatch = { ...fields };

      // The domain is the company's identity: claims are approved by it and
      // submissions are checked for duplicates on it. Only the rest of the URL moves.
      if (
        fields.website_url !== undefined &&
        toCompanyDomain(fields.website_url) !==
          toCompanyDomain(company.website_url)
      ) {
        throw new ValidationError("The website must stay on the same domain.", [
          {
            code: "domain_locked",
            message: `Keep the website on ${toCompanyDomain(company.website_url) ?? "its current domain"}. Contact us to move to another domain.`,
            path: "websiteUrl",
          },
        ]);
      }

      if (categories || locations) {
        const allowed = await catalogService.listAllowedValues();

        if (categories) {
          patch.categories = resolveCatalogValues(
            "categories",
            categories,
            allowed.categories,
          );
        }
        if (locations) {
          patch.locations = resolveCatalogValues(
            "locations",
            locations,
            allowed.locations,
          );
        }
      }

      if (fields.cover_url !== undefined) {
        patch.cover_url = fields.cover_url || null;
      }

      if (Object.keys(patch).length === 0) return company;

      const updated = await companiesRepository.updateListing({
        id: company.id,
        patch,
        updatedBy: userId,
      });

      // A linked image ("" removes it) replaces an uploaded one: its file
      // goes, but only once the row no longer points at it. The other way
      // round, a failed update would leave the page showing a deleted file.
      if (
        fields.cover_url !== undefined &&
        patch.cover_url !== company.cover_url
      ) {
        // The new cover is already saved: a leftover file never fails it.
        try {
          await companyCoverStorage.removeAllForCompany(company.id);
        } catch (error) {
          console.error("[company-members] old cover not removed", error);
        }
      }

      await catalogCacheService.expireCatalog();

      return updated;
    },

    async uploadCompanyCoverUseCase(userId, slug, file) {
      const { company } = await requireMembership(repositories, {
        userId,
        slug,
      });

      const contentType = checkImage(file.image);

      // Stored as what it is, whatever the request called it.
      const coverUrl = await companyCoverStorage.upload(company.id, {
        image: file.image,
        contentType,
      });
      const updated = await companiesRepository.updateListing({
        id: company.id,
        patch: { cover_url: coverUrl },
        updatedBy: userId,
      });

      // Only now that the row points at the new file. A leftover file is
      // harmless and goes with the next upload, so this never fails the save.
      try {
        await companyCoverStorage.removeOthers(company.id, coverUrl);
      } catch (error) {
        console.error("[company-members] older covers not removed", error);
      }

      await catalogCacheService.expireCatalog();

      return updated;
    },

    async uploadCompanyLogoUseCase(userId, slug, image) {
      const { company } = await requireMembership(repositories, {
        userId,
        slug,
      });

      checkImage(image);
      const logo = await logoImageService.prepare(image);
      if (!logo) throw unsupportedImage();

      const logoUrl = await companyLogoStorage.upload(company.id, logo.png);
      const updated = await companiesRepository.updateListing({
        id: company.id,
        patch: { logo_url: logoUrl },
        updatedBy: userId,
      });

      // On its own, after the logo: the database clears the colour whenever
      // the logo changes. If it fails, the daily job works it out.
      let brandColor: string | null = null;
      try {
        await companiesRepository.setBrandColor({
          id: company.id,
          logoUrl,
          brandColor: logo.brandColor,
        });
        brandColor = logo.brandColor;
      } catch (error) {
        console.error("[company-members] brand colour not stored", error);
      }

      await catalogCacheService.expireCatalog();

      return { ...updated, brand_color: brandColor };
    },

    async removeCompanyLogoUseCase(userId, slug) {
      const { company } = await requireMembership(repositories, {
        userId,
        slug,
      });
      if (!company.logo_url) return company;

      const updated = await companiesRepository.updateListing({
        id: company.id,
        patch: { logo_url: null },
        updatedBy: userId,
      });

      // Only now that the row no longer points at it. A leftover file is
      // harmless: the next upload replaces it.
      try {
        await companyLogoStorage.remove(company.id);
      } catch (error) {
        console.error("[company-members] logo file not removed", error);
      }

      await catalogCacheService.expireCatalog();

      return updated;
    },

    async getCompanyTeamUseCase(userId, slug) {
      const { company, role } = await requireMembership(repositories, {
        userId,
        slug,
      });

      const [members, invitations] = await Promise.all([
        companyMembersRepository.list(company.id),
        role === "owner"
          ? companyInvitationsRepository.listForCompany(company.id)
          : Promise.resolve([]),
      ]);

      return { role, members, invitations };
    },

    async removeCompanyMemberUseCase(userId, slug, memberUserId) {
      const { company } = await requireMembership(repositories, {
        userId,
        slug,
        ownerOnly: true,
      });

      if (memberUserId === userId) {
        throw new ValidationError(
          "To leave, use Leave company, or hand the company over first.",
        );
      }

      if (!(await companyMembersRepository.remove(company.id, memberUserId))) {
        throw new NotFoundError("Member not found.");
      }
    },

    async leaveCompanyUseCase(userId, slug) {
      const { company, role } = await requireMembership(repositories, {
        userId,
        slug,
      });

      if (role === "editor") {
        await companyMembersRepository.remove(company.id, userId);
        return { companyUnclaimed: false };
      }

      // No editors on an unowned company: they can claim it themselves.
      await companyInvitationsRepository.deleteAllForCompany(company.id);
      await companyMembersRepository.removeAll(company.id);
      await catalogCacheService.expireCatalog();

      return { companyUnclaimed: true };
    },

    async transferCompanyOwnershipUseCase(userId, slug, toUserId) {
      const { company } = await requireMembership(repositories, {
        userId,
        slug,
        ownerOnly: true,
      });

      const transferred = await companyMembersRepository.transferOwnership({
        companyId: company.id,
        fromUserId: userId,
        toUserId,
      });

      if (!transferred) {
        throw new ValidationError(
          "Ownership can only go to an editor of this company.",
          [
            {
              code: "not_an_editor",
              message: "Pick one of the company's editors.",
              path: "userId",
            },
          ],
        );
      }
    },
  };
};
