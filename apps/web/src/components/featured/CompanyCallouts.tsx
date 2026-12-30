"use client";

import {
  ClaimCompanyDialog,
  useCompanyRelation,
} from "@/components/companies/CompanyMemberActions";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetFeaturedStatus } from "@/hooks/featured";
import { ArrowRight, BadgeCheck, Rocket } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { FeatureCompanyDialog } from "./FeatureCompanyDialog";

/**
 * The one paid action on a company page: a primary button in the card's
 * header that opens the offer (price, perks, checkout). Hidden for hand-picked
 * companies and when nothing is for sale. Back from the checkout
 * (`?featured=success`), it waits for the payment to land, then refreshes the
 * page so the Featured badge shows.
 */
export const FeatureCompanyButton = ({
  slug,
  name,
  isHandPicked,
}: {
  slug: string;
  name: string;
  /** Featured for free, as far as the cached page knows: nothing to sell. */
  isHandPicked: boolean;
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const paymentStatus = searchParams.get("status");
  const returnedFromCheckout =
    searchParams.get("featured") === "success" &&
    (paymentStatus === null ||
      paymentStatus === "succeeded" ||
      paymentStatus === "processing");
  const { data: featured, isError } = useGetFeaturedStatus(slug, {
    waitForPayment: returnedFromCheckout,
  });
  const announced = useRef(false);

  useEffect(() => {
    if (!returnedFromCheckout || !featured?.paidUntil || announced.current)
      return;
    announced.current = true;
    toast.success(`${name} is featured`, {
      description: "Thanks! It's at the top of the directory now.",
    });
    // Drop the flag (no repeat on reload) and pick up the new badge.
    router.replace(pathname, { scroll: false });
    router.refresh();
  }, [returnedFromCheckout, featured?.paidUntil, name, router, pathname]);

  // Until the status arrives, hold the button's place, so it doesn't pop in
  // and push Share aside (on a phone, the whole page down). A hand-picked
  // company gets no button, so no placeholder either. If the status can't be
  // loaded there is nothing to sell: no button, and no placeholder left
  // shimmering for ever.
  if (isError) return null;
  if (!featured) {
    return isHandPicked ? null : <FeatureCompanyButtonSkeleton />;
  }

  if (featured.complimentary || (!featured.offer && !featured.extendedOffer))
    return null;

  return (
    <FeatureCompanyDialog
      slug={slug}
      companyName={name}
      status={featured}
      trigger={
        <Button size="sm">
          <Rocket />
          {featured.paidUntil ? "Extend featured" : "Feature this company"}
        </Button>
      }
    />
  );
};

/** The button's size, for the moment before it is known. */
export const FeatureCompanyButtonSkeleton = () => (
  <Skeleton aria-hidden="true" className="h-9 w-[11.25rem] bg-primary/15" />
);

/**
 * One quiet line at the foot of an unclaimed company's card. The page already
 * knows nobody owns the company, so the line renders at once (no jump) and
 * only steps aside for its owner and people who already claimed it. Editors
 * see it when the owner's account is gone: without an owner, nobody can manage
 * the team.
 */
export const ClaimCompanyStrip = ({
  slug,
  name,
  isClaimed,
}: {
  slug: string;
  name: string;
  isClaimed: boolean;
}) => {
  const { role, hasPendingClaim, isAuthenticated } = useCompanyRelation(
    slug,
    isClaimed,
  );

  if (isClaimed || role === "owner" || hasPendingClaim) return null;

  const isEditor = role === "editor";

  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border/60 pt-4 text-sm text-muted-foreground">
      <BadgeCheck
        aria-hidden="true"
        className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
      />
      <span>{isEditor ? `${name} has no owner.` : `Work at ${name}?`}</span>
      <ClaimCompanyDialog
        slug={slug}
        name={name}
        isAuthenticated={isAuthenticated}
        trigger={
          <button
            type="button"
            className="group inline-flex items-center gap-1 rounded-sm font-medium text-emerald-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 dark:text-emerald-400"
          >
            {isEditor ? "Become the owner" : "Claim and edit this page"}
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        }
      />
    </p>
  );
};
