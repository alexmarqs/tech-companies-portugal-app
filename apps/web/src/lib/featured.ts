import type { FeaturedOffer, FeaturedOffers } from "./api/featured";

/** "€49" (cents dropped when whole). */
export const formatFeaturedPrice = ({
  amount,
  currency,
}: Pick<FeaturedOffer, "amount" | "currency">) => {
  const value = amount / 100;

  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value);
};

/** Compare the long placement with buying the same number of days in 30-day blocks. */
export const getFeaturedSavings = ({
  offer,
  extendedOffer,
}: FeaturedOffers) => {
  if (!offer || !extendedOffer || offer.currency !== extendedOffer.currency) {
    return 0;
  }
  const regularTotal = offer.amount * (extendedOffer.days / offer.days);
  return regularTotal > extendedOffer.amount
    ? Math.floor(((regularTotal - extendedOffer.amount) * 100) / regularTotal)
    : 0;
};

/** "17 Jan 2027". */
export const formatFeaturedDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));

/** What being featured gets a company (also on the pricing card). */
export const FEATURED_PERKS = [
  "Top of the directory, its category and its city pages",
  "Highlighted card with a Featured badge",
] as const;
