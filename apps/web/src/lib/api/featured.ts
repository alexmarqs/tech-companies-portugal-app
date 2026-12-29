import type { InferResponseType } from "@tech-companies-portugal/api/internal-client";
import { internalApi, throwApiError } from "./internal-client";

const featuredApiClient = internalApi.featured[":slug"];

export type FeaturedStatus = InferResponseType<
  typeof featuredApiClient.$get,
  200
>;
export type FeaturedOffer = NonNullable<FeaturedStatus["offer"]>;
export type FeaturedOffers = Pick<FeaturedStatus, "offer" | "extendedOffer">;

/** Current Featured prices for the available durations. */
export const getFeaturedOffers = async (): Promise<FeaturedOffers> => {
  const response = await internalApi.featured.$get();
  if (response.status !== 200) {
    return throwApiError(response, "Unable to load the price.");
  }

  return response.json();
};

/** Public: works signed out. */
export const getFeaturedStatus = async (
  slug: string,
): Promise<FeaturedStatus> => {
  const response = await featuredApiClient.$get({ param: { slug } });
  if (response.status !== 200) {
    return throwApiError(response, "Unable to load the featured placement.");
  }

  return response.json();
};

/** Where to pay: the provider's hosted checkout. Works signed out. */
export const startFeaturedCheckout = async ({
  slug,
  days,
}: {
  slug: string;
  days: FeaturedOffer["days"];
}): Promise<{ url: string }> => {
  const response = await featuredApiClient.checkout.$post({
    param: { slug },
    query: { days: `${days}` },
  });

  if (response.status !== 200) {
    return throwApiError(response, "Unable to start the checkout.");
  }

  return response.json();
};
