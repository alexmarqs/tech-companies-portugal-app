import { z } from "@hono/zod-openapi";
import {
  MAX_COMPANY_CATEGORIES,
  MAX_COMPANY_LOCATIONS,
} from "@tech-companies-portugal/core";

// Field rules for company data written through the API (submissions and
// member edits), shared by the internal and v1 routes so both validate the
// same way. Limits match the `company_submissions` checks.

const isHttpUrl = (value: string) => {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

const isOnHost = (value: string, host: string) => {
  try {
    const { hostname } = new URL(value);
    return hostname === host || hostname.endsWith(`.${host}`);
  } catch {
    return false;
  }
};

export const HttpUrlSchema = z
  .string()
  .trim()
  .max(300)
  .refine(isHttpUrl, "Use an http(s) URL.");

/** '' clears the link, as the `companies` table stores "none". */
const optionalUrlOn = (host?: string) =>
  z
    .string()
    .trim()
    .max(300)
    .refine(
      (value) =>
        value === "" || (isHttpUrl(value) && (!host || isOnHost(value, host))),
      host ? `Use a URL on ${host}.` : "Use an http(s) URL.",
    );

export const CompanyNameSchema = z.string().trim().min(1).max(100);
export const CompanyDescriptionSchema = z.string().trim().min(1).max(500);
export const CareersUrlSchema = optionalUrlOn();
export const GithubUrlSchema = optionalUrlOn("github.com");
export const InstagramUrlSchema = optionalUrlOn("instagram.com");
export const FacebookUrlSchema = optionalUrlOn("facebook.com");

const CatalogValueSchema = z.string().trim().min(1).max(80);

export const CategoriesSchema = z
  .array(CatalogValueSchema)
  .min(1)
  .max(MAX_COMPANY_CATEGORIES)
  .openapi({
    description:
      "Existing categories, by name or slug (see `GET /categories`). At least one.",
    example: ["fintech"],
  });

export const LocationsSchema = z
  .array(CatalogValueSchema)
  .max(MAX_COMPANY_LOCATIONS)
  .openapi({
    description: "Existing locations, by name or slug (see `GET /locations`).",
    example: ["lisboa"],
  });

export const OtherLocationSchema = z.string().trim().max(80).openapi({
  description: "Legacy field for a single city suggestion.",
});

/** The fields every submission has, internal form and v1 API alike. */
export const SubmissionFieldsSchema = z.object({
  name: CompanyNameSchema.openapi({ example: "Acme" }),
  websiteUrl: HttpUrlSchema.openapi({ example: "https://acme.pt" }),
  description: CompanyDescriptionSchema.openapi({
    example: "Payments infrastructure for Portuguese SMEs.",
  }),
  categories: z
    .array(CatalogValueSchema)
    .max(MAX_COMPANY_CATEGORIES)
    .openapi({
      description:
        "Existing categories, by name or slug. Can be empty if suggesting a category.",
      example: ["fintech"],
    }),
  locations: LocationsSchema.default([]),
  suggestedCategories: z
    .array(CatalogValueSchema)
    .max(MAX_COMPANY_CATEGORIES)
    .optional(),
  suggestedLocations: z
    .array(CatalogValueSchema)
    .max(MAX_COMPANY_LOCATIONS)
    .optional(),
  otherLocation: OtherLocationSchema.optional(),
  careersUrl: CareersUrlSchema.optional(),
  githubUrl: GithubUrlSchema.optional(),
  submitterEmail: z.email().max(254).optional().openapi({
    description: "Optional. Gets one email when the submission is reviewed.",
  }),
});

/** A link to an image hosted elsewhere; "" removes the cover. */
export const CoverUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => value === "" || /^https:\/\/\S+$/.test(value),
    "Use an https:// link to an image.",
  );

/**
 * What a member may change on a listing, internal form and v1 API alike.
 * Unknown keys (name, slug, …) are stripped: never editable. The website may
 * change only within its current domain (checked in the use case).
 */
export const UpdateCompanyFieldsSchema = z
  .object({
    description: CompanyDescriptionSchema,
    websiteUrl: HttpUrlSchema.openapi({
      description: "Must stay on the listing's current domain.",
    }),
    coverUrl: CoverUrlSchema.openapi({
      description:
        'An `https` link to the header image of the company page. `""` removes the cover.',
    }),
    careersUrl: CareersUrlSchema,
    githubUrl: GithubUrlSchema,
    instagramUrl: InstagramUrlSchema,
    facebookUrl: FacebookUrlSchema,
    categories: CategoriesSchema,
    locations: z
      .array(CatalogValueSchema)
      .min(1)
      .max(MAX_COMPANY_LOCATIONS)
      .openapi({
        description:
          "Existing locations, by name or slug (see `GET /locations`). At least one.",
        example: ["lisboa"],
      }),
  })
  .partial()
  .refine((body) => Object.keys(body).length > 0, {
    message: "Provide at least one field to update.",
  });

/** A cover or logo upload; type and size are checked by the use case. */
export const UploadImageFormSchema = z.object({
  file: z
    .custom<File>((value) => value instanceof File, "Choose an image.")
    .openapi({
      type: "string",
      format: "binary",
      description: "JPEG, PNG or WebP, up to 2 MB.",
    }),
});
