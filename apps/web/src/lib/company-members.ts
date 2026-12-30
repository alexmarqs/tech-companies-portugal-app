import { toCompanyDomain } from "@tech-companies-portugal/core";
import type {
  CompanyMemberRole,
  EditableCompany,
  UpdateCompanyBody,
} from "./api/companies";
import { normalizeUrlInput } from "./company-submissions";
import type { CompanyEditorTab } from "./search-params";

// Pure helpers for the company editor and team: no I/O, unit tested next to
// this file.

const DAY_MS = 24 * 60 * 60 * 1000;

/** The company editor, on its Listing tab unless `tab` says otherwise. */
export const companyEditorHref = (slug: string, tab?: CompanyEditorTab) =>
  `/settings/companies/${slug}${tab ? `?tab=${tab}` : ""}`;

export const ROLE_LABELS: Record<CompanyMemberRole, string> = {
  owner: "Owner",
  editor: "Editor",
};

/** "Expires in 5 days", "Expires within a day" or "Expired". */
export const formatInvitationExpiry = (expiresAt: string, now = Date.now()) => {
  const remaining = Date.parse(expiresAt) - now;

  if (!(remaining > 0)) return "Expired";

  const days = Math.ceil(remaining / DAY_MS);

  return days === 1 ? "Expires within a day" : `Expires in ${days} days`;
};

export type ListingFormValues = Pick<
  EditableCompany,
  | "description"
  | "websiteUrl"
  | "careersUrl"
  | "githubUrl"
  | "instagramUrl"
  | "facebookUrl"
  | "categories"
  | "locations"
>;

export const toListingFormValues = (
  company: EditableCompany,
): ListingFormValues => ({
  description: company.description,
  websiteUrl: company.websiteUrl,
  careersUrl: company.careersUrl,
  githubUrl: company.githubUrl,
  instagramUrl: company.instagramUrl,
  facebookUrl: company.facebookUrl,
  categories: company.categories,
  locations: company.locations,
});

const URL_FIELDS = [
  "careersUrl",
  "githubUrl",
  "instagramUrl",
  "facebookUrl",
] as const;

const sameValues = (a: string[], b: string[]) =>
  a.length === b.length && a.every((value) => b.includes(value));

/**
 * Only the fields that changed, ready for `PATCH`; `{}` when nothing did.
 * URLs get `https://` when typed without a scheme ("" clears them).
 */
export const getListingChanges = (
  initial: ListingFormValues,
  values: ListingFormValues,
): UpdateCompanyBody => {
  const changes: UpdateCompanyBody = {};

  const description = values.description.trim();
  if (description !== initial.description.trim()) {
    changes.description = description;
  }

  // Never sent empty: the form refuses a blank website before this runs.
  const websiteUrl = normalizeUrlInput(values.websiteUrl);
  if (websiteUrl && websiteUrl !== initial.websiteUrl) {
    changes.websiteUrl = websiteUrl;
  }

  for (const field of URL_FIELDS) {
    const value = normalizeUrlInput(values[field]);
    if (value !== initial[field]) changes[field] = value;
  }

  if (!sameValues(initial.categories, values.categories)) {
    changes.categories = values.categories;
  }

  if (!sameValues(initial.locations, values.locations)) {
    changes.locations = values.locations;
  }

  return changes;
};

/**
 * Why a typed website can't be saved, or null when it can: it must be a URL
 * on the company's current domain (`www.` and the path are free to change).
 */
export const getWebsiteError = (
  currentUrl: string,
  typed: string,
): string | null => {
  const domain = toCompanyDomain(currentUrl);
  const typedDomain = toCompanyDomain(normalizeUrlInput(typed));

  if (!typedDomain) return "Enter the company's website.";
  if (domain && typedDomain !== domain) {
    return `Keep the website on ${domain}. Contact us to move to another domain.`;
  }
  return null;
};

/** Copy for the "Leave company" confirmation. */
export const getLeaveCompanyCopy = ({
  role,
  companyName,
  hasEditors,
}: {
  role: CompanyMemberRole;
  companyName: string;
  hasEditors: boolean;
}) => {
  if (role === "editor") {
    return {
      title: `Leave ${companyName}?`,
      description:
        "You will no longer be able to edit this listing. The owner can invite you again.",
      confirmLabel: "Leave company",
    };
  }

  return {
    title: `Give up ${companyName}?`,
    description: `You're the owner. If you leave, every member and pending invitation is removed and ${companyName} becomes unclaimed, so anyone can claim it.${
      hasEditors
        ? " To keep the team, make one of the editors the owner first."
        : ""
    }`,
    confirmLabel: "Leave and unclaim",
  };
};

export const IMAGE_FILE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/** Why a cover or logo file can't be uploaded, before sending it. */
export const getImageFileError = (
  file: Pick<File, "type" | "size">,
): string | null => {
  if (!IMAGE_FILE_TYPES.includes(file.type)) {
    return "Use a JPEG, PNG or WebP image.";
  }
  return file.size > MAX_IMAGE_BYTES ? "Use an image up to 2 MB." : null;
};
