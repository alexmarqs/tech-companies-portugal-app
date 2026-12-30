"use client";

import {
  ClaimCompanyDialog,
  useCompanyRelation,
} from "@/components/companies/CompanyMemberActions";
import { Button } from "@/components/ui/button";
import { useGetFeaturedStatus } from "@/hooks/featured";
import { ArrowRight, BadgeCheck, Rocket } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { FeatureCompanyDialog } from "./FeatureCompanyDialog";

/** How old the offer can be before opening the dialog asks again. */
const REOPEN_REFRESH_MS = 5000;

/**
 * The one paid action on a company page: a primary button in the card's
 * header that opens the offer (price, perks, checkout). It comes with the
 * cached page, so it never pops in; the price and free spots are asked for once
 * someone points at it or opens it. The page leaves it out for hand-picked
 * companies: there is nothing to sell.
 */
export const FeatureCompanyButton = ({
  slug,
  name,
  featuredUntil,
}: {
  slug: string;
  name: string;
  /** End of a paid placement, as far as the cached page knows. */
  featuredUntil: string | null;
}) => {
  const [shouldLoadOffer, setShouldLoadOffer] = useState(false);
  const {
    data: status,
    dataUpdatedAt,
    isError,
    isFetching,
    refetch,
  } = useGetFeaturedStatus(slug, { enabled: shouldLoadOffer });
  const load = () => setShouldLoadOffer(true);
  const open = () => {
    load();
    // An extension just paid, or a spot just sold, shows up here.
    if (status && Date.now() - dataUpdatedAt > REOPEN_REFRESH_MS) refetch();
  };
  const paidUntil = status ? status.paidUntil : featuredUntil;

  return (
    <FeatureCompanyDialog
      slug={slug}
      companyName={name}
      status={status}
      featuredUntil={featuredUntil}
      onOpenChange={(isOpen) => isOpen && open()}
      onRetry={isError && !isFetching ? () => refetch() : undefined}
      trigger={
        <Button size="sm" onPointerEnter={load} onFocus={load}>
          <Rocket />
          {paidUntil ? "Extend featured" : "Feature this company"}
        </Button>
      }
    />
  );
};

/**
 * Back from the checkout (`?featured=success`), waits for the payment to land,
 * then refreshes the page so the Featured badge shows. Renders nothing, and
 * sits apart from the button because reading the URL would keep the button out
 * of the cached page.
 */
export const FeaturedPaymentWatcher = ({
  slug,
  name,
}: {
  slug: string;
  name: string;
}) => {
  const searchParams = useSearchParams();
  const paymentStatus = searchParams.get("status");
  const returnedFromCheckout =
    searchParams.get("featured") === "success" &&
    (paymentStatus === null ||
      paymentStatus === "succeeded" ||
      paymentStatus === "processing");
  const router = useRouter();
  const pathname = usePathname();
  const { data: status } = useGetFeaturedStatus(slug, {
    enabled: returnedFromCheckout,
    waitForPayment: returnedFromCheckout,
  });
  const announced = useRef(false);

  useEffect(() => {
    if (!returnedFromCheckout || !status?.paidUntil || announced.current)
      return;
    announced.current = true;
    toast.success(`${name} is featured`, {
      description: "Thanks! It's at the top of the directory now.",
    });
    // Drop the flag (no repeat on reload), then let other pages pick up the
    // badge. Not `router.replace`: when this visit is the one that rebuilt the
    // cached page, it reloads the whole page and the message is lost.
    window.history.replaceState(null, "", pathname);
    router.refresh();
  }, [returnedFromCheckout, status?.paidUntil, name, router, pathname]);

  return null;
};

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
