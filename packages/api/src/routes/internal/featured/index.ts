import { OpenAPIHono, createRoute } from "@hono/zod-openapi";
import { getFeaturedUseCases } from "../../../composition-root";
import { getClientIp } from "../../../lib/client-ip";
import type { OptionalSessionEnv } from "../../../middleware/session";
import { zodValidationHook } from "../../../middleware/zod-validation-hook";
import { ErrorSchema, jsonContent } from "../../../openapi-schema-helpers";
import {
  toCheckoutUrlResponse,
  toFeaturedPriceResponse,
  toFeaturedStatusResponse,
} from "./mappers";
import {
  CheckoutUrlSchema,
  CompanySlugParamsSchema,
  FeaturedCheckoutQuerySchema,
  FeaturedPriceSchema,
  FeaturedStatusSchema,
} from "./schemas";

const params = { params: CompanySlugParamsSchema };

const getFeaturedPriceRoute = createRoute({
  method: "get",
  path: "/",
  responses: {
    200: jsonContent(FeaturedPriceSchema, "What a featured placement costs"),
  },
});

const getFeaturedStatusRoute = createRoute({
  method: "get",
  path: "/{slug}",
  request: params,
  responses: {
    200: jsonContent(FeaturedStatusSchema, "The company's featured placement"),
    404: jsonContent(ErrorSchema, "Company not found"),
  },
});

const startFeaturedCheckoutRoute = createRoute({
  method: "post",
  path: "/{slug}/checkout",
  request: { ...params, query: FeaturedCheckoutQuerySchema },
  responses: {
    200: jsonContent(CheckoutUrlSchema, "Where to pay"),
    400: jsonContent(ErrorSchema, "Invalid placement duration"),
    404: jsonContent(ErrorSchema, "Company not found"),
    409: jsonContent(ErrorSchema, "Featured for free, sold out or not on sale"),
    429: jsonContent(ErrorSchema, "Too many checkouts started"),
  },
});

/**
 * Mounted at `/featured`; open to signed-out visitors: anyone can feature a
 * listed company. A signed-in buyer is recorded on the purchase.
 */
export const featuredApp = new OpenAPIHono<OptionalSessionEnv>({
  defaultHook: zodValidationHook,
})
  .openapi(getFeaturedPriceRoute, async (c) => {
    const featuredUseCases = await getFeaturedUseCases();
    const offers = await featuredUseCases.getFeaturedOffersUseCase();
    return c.json(toFeaturedPriceResponse(offers), 200);
  })
  .openapi(getFeaturedStatusRoute, async (c) => {
    const featuredUseCases = await getFeaturedUseCases();
    const status = await featuredUseCases.getFeaturedStatusUseCase(
      c.req.valid("param").slug,
    );
    return c.json(toFeaturedStatusResponse(status), 200);
  })
  .openapi(startFeaturedCheckoutRoute, async (c) => {
    const featuredUseCases = await getFeaturedUseCases();
    const checkout = await featuredUseCases.startFeaturedCheckoutUseCase({
      slug: c.req.valid("param").slug,
      days: c.req.valid("query").days === "90" ? 90 : undefined,
      userId: c.get("userId") ?? null,
      clientIp: getClientIp(
        c.req.header("x-forwarded-for"),
        c.req.header("x-real-ip"),
      ),
    });
    return c.json(toCheckoutUrlResponse(checkout), 200);
  });
