import { OpenAPIHono, createRoute } from "@hono/zod-openapi";
import {
  getCompaniesUseCases,
  getCompanyMembersUseCases,
} from "../../../composition-root";
import {
  type ApiKeyEnv,
  withRequireWritePermission,
} from "../../../middleware/api-key";
import { zodValidationHook } from "../../../middleware/zod-validation-hook";
import {
  ErrorSchema,
  jsonBody,
  jsonContent,
} from "../../../openapi-schema-helpers";
import { UploadImageFormSchema } from "../../company-fields";
import { imageBodyLimit } from "../../image-upload";
import {
  notModified,
  protectedErrors,
  validationError,
  withETag,
} from "../responses";
import {
  toCompaniesResponse,
  toCompanyResponse,
  toUpdatedCompanyResponse,
} from "./mappers";
import {
  CompaniesQuerySchema,
  CompaniesResponseSchema,
  CompanyParamsSchema,
  CompanyResponseSchema,
  UpdateCompanyBodySchema,
} from "./schemas";

const listCompaniesRoute = createRoute({
  method: "get",
  path: "/",
  operationId: "listCompanies",
  summary: "List companies",
  description:
    "Returns matching companies in slug order, one page at a time. Narrow the list with exact category and location filters, and follow `meta.nextCursor` until it is null.",
  tags: ["Companies"],
  request: { query: CompaniesQuerySchema },
  responses: {
    200: withETag(jsonContent(CompaniesResponseSchema, "A page of companies")),
    400: validationError,
    304: notModified,
    ...protectedErrors,
  },
});

const getCompanyRoute = createRoute({
  method: "get",
  path: "/{slug}",
  operationId: "getCompany",
  summary: "Get a company",
  tags: ["Companies"],
  request: { params: CompanyParamsSchema },
  responses: {
    200: withETag(jsonContent(CompanyResponseSchema, "Company details")),
    400: validationError,
    404: jsonContent(ErrorSchema, "Company not found"),
    304: notModified,
    ...protectedErrors,
  },
});

const memberErrors = {
  400: validationError,
  403: jsonContent(
    ErrorSchema,
    "The API key is read-only, or its user is not a member of this company",
  ),
  404: jsonContent(ErrorSchema, "Company not found"),
  ...protectedErrors,
};

const updateCompanyRoute = createRoute({
  method: "patch",
  path: "/{slug}",
  operationId: "updateCompany",
  middleware: [withRequireWritePermission] as const,
  summary: "Update a company you manage",
  description: [
    "Changes the listing of a company the API key's user is a member of",
    "(they claimed it, or were invited as an editor). Send only the fields",
    "to change; the change is live at once. Needs a key created with edit",
    "access.",
    "",
    "The name and slug cannot be changed, and `websiteUrl` must stay on the",
    'same domain. For URL fields, `""` clears the link. `coverUrl` takes a',
    "link to an image hosted elsewhere; to upload a file instead, use",
    "`PUT /companies/{slug}/cover`.",
  ].join("\n"),
  tags: ["Companies"],
  request: {
    params: CompanyParamsSchema,
    ...jsonBody(UpdateCompanyBodySchema),
  },
  responses: {
    200: jsonContent(CompanyResponseSchema, "The updated company"),
    ...memberErrors,
  },
});

const uploadCompanyCoverRoute = createRoute({
  method: "put",
  path: "/{slug}/cover",
  operationId: "uploadCompanyCover",
  middleware: [withRequireWritePermission, imageBodyLimit] as const,
  summary: "Upload a cover image",
  description: [
    "Uploads the header image of the page of a company the API key's user",
    "is a member of, replacing the current one: JPEG, PNG or WebP, up to",
    '2 MB. Needs a key created with edit access. To remove the cover, `PATCH` the company with `coverUrl: ""`.',
  ].join("\n"),
  tags: ["Companies"],
  request: {
    params: CompanyParamsSchema,
    body: {
      required: true,
      content: { "multipart/form-data": { schema: UploadImageFormSchema } },
    },
  },
  responses: {
    200: jsonContent(CompanyResponseSchema, "The company with its new cover"),
    ...memberErrors,
  },
});

/** Mounted at `/companies`. */
export const companiesApp = new OpenAPIHono<ApiKeyEnv>({
  defaultHook: zodValidationHook,
})
  .openapi(listCompaniesRoute, async (c) => {
    const companiesUseCases = await getCompaniesUseCases();
    const result = await companiesUseCases.listCompaniesUseCase(
      c.req.valid("query"),
    );
    return c.json(toCompaniesResponse(result), 200);
  })
  .openapi(getCompanyRoute, async (c) => {
    const { slug } = c.req.valid("param");
    const companiesUseCases = await getCompaniesUseCases();
    const company = await companiesUseCases.getCompanyUseCase(slug);
    return c.json(toCompanyResponse(company), 200);
  })
  .openapi(updateCompanyRoute, async (c) => {
    const body = c.req.valid("json");
    const companyMembersUseCases = await getCompanyMembersUseCases();
    const updated = await companyMembersUseCases.updateCompanyListingUseCase(
      c.get("apiKey").userId,
      c.req.valid("param").slug,
      {
        description: body.description,
        website_url: body.websiteUrl,
        cover_url: body.coverUrl,
        careers_url: body.careersUrl,
        github_url: body.githubUrl,
        instagram_url: body.instagramUrl,
        facebook_url: body.facebookUrl,
        categories: body.categories,
        locations: body.locations,
      },
    );
    return c.json(toUpdatedCompanyResponse(updated), 200);
  })
  .openapi(uploadCompanyCoverRoute, async (c) => {
    const { file } = c.req.valid("form");
    const companyMembersUseCases = await getCompanyMembersUseCases();
    const updated = await companyMembersUseCases.uploadCompanyCoverUseCase(
      c.get("apiKey").userId,
      c.req.valid("param").slug,
      {
        image: new Uint8Array(await file.arrayBuffer()),
        contentType: file.type,
      },
    );
    return c.json(toUpdatedCompanyResponse(updated), 200);
  });
