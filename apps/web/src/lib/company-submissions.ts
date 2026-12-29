import type { ApiErrorDetail } from "./api/internal-client";
import type { SubmitCompanyBody } from "./api/submissions";
import type { UserCompanies, UserSubmission } from "./api/users";

// Pure helpers for the submit form and "Your submissions": no I/O, so they
// are unit tested next to this file.

export const DESCRIPTION_MAX_LENGTH = 500;
export {
  MAX_COMPANY_CATEGORIES as MAX_CATEGORIES,
  MAX_COMPANY_LOCATIONS as MAX_LOCATIONS,
} from "@tech-companies-portugal/core";

/** Field name → first error message; `form` holds errors with no field. */
export type FieldErrors = Partial<Record<string, string>>;

export type SubmitCompanyFormValues = {
  name: string;
  websiteUrl: string;
  description: string;
  categories: string[];
  locations: string[];
  careersUrl: string;
  githubUrl: string;
  submitterEmail: string;
  /** Honeypot: hidden from people, so only bots fill it in. */
  homepage: string;
};

export const EMPTY_SUBMIT_COMPANY_FORM: SubmitCompanyFormValues = {
  name: "",
  websiteUrl: "",
  description: "",
  categories: [],
  locations: [],
  careersUrl: "",
  githubUrl: "",
  submitterEmail: "",
  homepage: "",
};

/**
 * People type `acme.pt`; the API wants an http(s) URL. Adds `https://` when
 * there is no scheme, and keeps "" as "".
 */
export const normalizeUrlInput = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
};

/** Checks the API can't phrase well for a form (empty pickers). */
export const validateSubmission = (
  values: SubmitCompanyFormValues,
): FieldErrors => {
  const errors: FieldErrors = {};

  if (values.categories.length === 0) {
    errors.categories = "Select or type at least one category.";
  }

  if (values.locations.length === 0) {
    errors.locations = "Select or type at least one city.";
  }

  return errors;
};

/** The request body: optional fields are omitted when empty, never "". */
export const toSubmitCompanyBody = (
  values: SubmitCompanyFormValues,
  catalog: Pick<SubmitCompanyFormValues, "categories" | "locations">,
): SubmitCompanyBody => {
  const suggestedCategories = values.categories.filter(
    (name) => !catalog.categories.includes(name),
  );
  const suggestedLocations = values.locations.filter(
    (name) => !catalog.locations.includes(name),
  );
  const careersUrl = normalizeUrlInput(values.careersUrl);
  const githubUrl = normalizeUrlInput(values.githubUrl);
  const submitterEmail = values.submitterEmail.trim();

  return {
    name: values.name.trim(),
    websiteUrl: normalizeUrlInput(values.websiteUrl),
    description: values.description.trim(),
    categories: values.categories.filter((name) =>
      catalog.categories.includes(name),
    ),
    locations: values.locations.filter((name) =>
      catalog.locations.includes(name),
    ),
    ...(suggestedCategories.length ? { suggestedCategories } : {}),
    ...(suggestedLocations.length ? { suggestedLocations } : {}),
    ...(careersUrl ? { careersUrl } : {}),
    ...(githubUrl ? { githubUrl } : {}),
    ...(submitterEmail ? { submitterEmail } : {}),
    homepage: values.homepage,
  };
};

/**
 * Maps the API's error details to form fields: `categories.0` → `categories`.
 * The first message per field wins; details with no path go to `form`.
 */
export const toFieldErrors = (details: ApiErrorDetail[]): FieldErrors => {
  const errors: FieldErrors = {};

  for (const detail of details) {
    const path = detail.path.split(".")[0];
    const field =
      path === "suggestedCategories"
        ? "categories"
        : path === "suggestedLocations"
          ? "locations"
          : path || "form";
    errors[field] ??= detail.message;
  }

  return errors;
};

/**
 * Where the submitter stands with the company they got added: free to claim,
 * waiting for their claim, or nothing to offer (it has an owner, they are
 * already on its team, or it isn't listed).
 */
export const getSubmissionClaim = (
  submission: Pick<UserSubmission, "companySlug" | "companyClaimable">,
  userCompanies: UserCompanies | undefined,
): "claimable" | "pending" | null => {
  const slug = submission.companySlug;
  if (!slug || !submission.companyClaimable || !userCompanies) return null;
  if (userCompanies.memberships.some(({ company }) => company.slug === slug)) {
    return null;
  }

  return userCompanies.claims.some(
    ({ company, status }) => company.slug === slug && status === "pending",
  )
    ? "pending"
    : "claimable";
};

export type SubmissionStatusTone =
  | "pending"
  | "approved"
  | "added"
  | "rejected";

export type SubmissionStatus = {
  label: string;
  tone: SubmissionStatusTone;
  /** The company page, once the company is in the directory. */
  href: string | null;
};

export const getSubmissionStatus = (
  submission: Pick<UserSubmission, "status" | "companySlug" | "processedAt">,
): SubmissionStatus => {
  if (submission.status === "pending") {
    return { label: "Under review", tone: "pending", href: null };
  }

  if (submission.status === "rejected") {
    return { label: "Not added", tone: "rejected", href: null };
  }

  // Approved: applied by the review job, which sets `processedAt`.
  if (submission.processedAt === null) {
    return { label: "Approved, live soon", tone: "approved", href: null };
  }

  return {
    label: "Added",
    tone: "added",
    href: submission.companySlug ? `/company/${submission.companySlug}` : null,
  };
};
