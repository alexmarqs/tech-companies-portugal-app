"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useGetFeaturedOffers } from "@/hooks/featured";
import { formatFeaturedPrice, getFeaturedSavings } from "@/lib/featured";

/**
 * The price of a featured placement, as the checkout charges it. Renders
 * nothing when it can't be loaded or nothing is for sale: a page should not
 * quote a price it cannot honour.
 */
export const FeaturedPrice = () => {
  const { data: offers, isPending } = useGetFeaturedOffers();

  if (isPending) {
    return <Skeleton aria-hidden className="h-9 w-40 bg-primary/15" />;
  }
  if (!offers) return null;
  const { offer, extendedOffer } = offers;
  if (!offer && !extendedOffer) return null;
  const savings = getFeaturedSavings(offers);

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {[offer, extendedOffer].map((option) =>
        option ? (
          <li key={option.days} className="rounded-lg border p-3">
            <p className="text-sm font-medium">{option.days} days</p>
            <p className="text-2xl font-bold tracking-tight">
              {formatFeaturedPrice(option)}
            </p>
            {option.days === 90 && savings > 0 && (
              <p className="text-xs text-muted-foreground">
                Save {savings}% vs. three 30-day placements
              </p>
            )}
          </li>
        ) : null,
      )}
    </ul>
  );
};
