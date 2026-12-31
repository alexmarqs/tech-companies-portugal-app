import {
  type FeaturedOffers,
  type FeaturedStatus,
  getFeaturedOffers,
  getFeaturedStatus,
  startFeaturedCheckout,
} from "@/lib/api/featured";
import type { ApiError } from "@/lib/api/internal-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export enum FeaturedServerKeys {
  GET_FEATURED_OFFERS = "GET_FEATURED_OFFERS",
  GET_FEATURED_STATUS = "GET_FEATURED_STATUS",
  START_FEATURED_CHECKOUT = "START_FEATURED_CHECKOUT",
}

/** Current one-time prices. */
export const useGetFeaturedOffers = () =>
  useQuery<FeaturedOffers, ApiError>({
    queryKey: [FeaturedServerKeys.GET_FEATURED_OFFERS],
    queryFn: getFeaturedOffers,
    staleTime: 5 * 60 * 1000,
  });

const featuredStatusQuery = (slug: string) => ({
  queryKey: [FeaturedServerKeys.GET_FEATURED_STATUS, slug],
  queryFn: () => getFeaturedStatus(slug),
});

/**
 * `enabled: false` only reads what `usePrefetchFeaturedStatus` has fetched.
 * `waitForPayment`: just back from the checkout, the provider's webhook may
 * not have landed yet, so poll until the placement shows (up to a minute).
 */
export const useGetFeaturedStatus = (
  slug: string,
  {
    enabled = true,
    waitForPayment = false,
  }: { enabled?: boolean; waitForPayment?: boolean } = {},
) =>
  useQuery<FeaturedStatus, ApiError>({
    ...featuredStatusQuery(slug),
    enabled,
    refetchInterval: (query) =>
      waitForPayment &&
      !query.state.data?.paidUntil &&
      query.state.dataUpdateCount < 20
        ? 3000
        : false,
  });

/**
 * Fetches the status before it is needed: when there is none yet, or it is
 * more than a few seconds old (an extension just paid, a spot just sold).
 */
export const usePrefetchFeaturedStatus = (slug: string) => {
  const queryClient = useQueryClient();

  return () =>
    queryClient.prefetchQuery({
      ...featuredStatusQuery(slug),
      staleTime: 5000,
    });
};

/** Resolves to the checkout URL the browser leaves for. */
export const useStartFeaturedCheckout = () =>
  useMutation<
    { url: string },
    ApiError,
    Parameters<typeof startFeaturedCheckout>[0]
  >({
    mutationKey: [FeaturedServerKeys.START_FEATURED_CHECKOUT],
    mutationFn: startFeaturedCheckout,
  });
