"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useStartFeaturedCheckout } from "@/hooks/featured";
import type { FeaturedOffer, FeaturedStatus } from "@/lib/api/featured";
import {
  FEATURED_PERKS,
  formatFeaturedDate,
  formatFeaturedPrice,
  getFeaturedSavings,
} from "@/lib/featured";
import { PUBLIC_CONTACT_EMAIL } from "@/lib/utils";
import { Check, Loader2, Rocket } from "lucide-react";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";

/**
 * What a placement gets and what it costs, then off to the provider's
 * checkout. Anyone can buy, signed in or not; a running placement is
 * extended by the days bought.
 */
export const FeatureCompanyDialog = ({
  slug,
  companyName,
  status,
  trigger,
}: {
  slug: string;
  companyName: string;
  status: FeaturedStatus;
  trigger: ReactNode;
}) => {
  const checkout = useStartFeaturedCheckout();
  const leaving = checkout.isPending || checkout.isSuccess;
  const { offer, extendedOffer, paidUntil, soldOut } = status;
  const [selectedDays, setSelectedDays] = useState<FeaturedOffer["days"]>(30);
  const selectedOffer =
    selectedDays === 90 ? (extendedOffer ?? offer) : (offer ?? extendedOffer);
  const savings = getFeaturedSavings(status);
  const checkoutSoldOut = checkout.error?.details.some(
    ({ code }) => code === "featured_sold_out",
  );
  const capacityReached = soldOut || checkoutSoldOut;

  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Rocket className="size-4 text-primary" />
            Feature {companyName}
          </DialogTitle>
          <DialogDescription>
            {paidUntil
              ? `Featured until ${formatFeaturedDate(paidUntil)}. Another purchase adds its days on top.`
              : "Put it in front of everyone browsing the directory."}
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2">
          {FEATURED_PERKS.map((perk) => (
            <li key={perk} className="flex items-start gap-2 text-sm">
              <Check className="mt-0.5 size-4 shrink-0 text-primary" />
              {perk}
            </li>
          ))}
        </ul>

        <div className="rounded-xl border bg-muted/40 p-4">
          {selectedOffer ? (
            <>
              {offer && extendedOffer ? (
                <fieldset disabled={leaving} className="space-y-2">
                  <legend className="mb-2 text-sm font-medium">
                    Placement duration
                  </legend>
                  {[offer, extendedOffer].map((option) => (
                    <label
                      key={option.days}
                      className="flex cursor-pointer items-start gap-3 rounded-lg border bg-background p-3 text-sm has-[:checked]:border-primary"
                    >
                      <input
                        type="radio"
                        name="featured-duration"
                        className="mt-1 accent-primary"
                        checked={selectedOffer.days === option.days}
                        onChange={() => setSelectedDays(option.days)}
                      />
                      <span className="flex-1">
                        <span className="block font-medium">
                          {option.days} days
                        </span>
                        {option.days === 90 && savings > 0 && (
                          <span className="text-xs text-muted-foreground">
                            Save {savings}% vs. three 30-day placements
                          </span>
                        )}
                      </span>
                      <span className="font-semibold">
                        {formatFeaturedPrice(option)}
                      </span>
                    </label>
                  ))}
                </fieldset>
              ) : (
                <p className="font-semibold">
                  {formatFeaturedPrice(selectedOffer)} for {selectedOffer.days}{" "}
                  days
                </p>
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                One payment. No account needed. Your receipt goes to the email
                you enter at checkout.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Featured placement isn&apos;t on sale right now.
            </p>
          )}
          {capacityReached && (
            <p className="mt-3 text-sm">
              All paid Featured spots are taken right now. Check back soon or{" "}
              {PUBLIC_CONTACT_EMAIL ? (
                <>
                  email me at{" "}
                  <a
                    className="break-all text-primary underline underline-offset-4"
                    href={`mailto:${PUBLIC_CONTACT_EMAIL}?subject=${encodeURIComponent("Featured placement on Tech Companies Portugal")}`}
                  >
                    {PUBLIC_CONTACT_EMAIL}
                  </a>
                </>
              ) : (
                <a
                  className="text-primary underline underline-offset-4"
                  href="https://www.linkedin.com/in/alexandre-marques-ba87a877"
                  target="_blank"
                  rel="noreferrer"
                >
                  contact me on LinkedIn
                </a>
              )}
              .
            </p>
          )}
        </div>

        {selectedOffer && !soldOut && (
          <p className="text-xs text-muted-foreground">
            One-time payment through Link.{" "}
            <a
              href="/terms#featured"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4"
            >
              Terms and refunds
            </a>
            {" · "}
            <a
              href="/policy"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4"
            >
              Privacy policy
            </a>
          </p>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={leaving}>
              Not now
            </Button>
          </DialogClose>
          <Button
            disabled={!selectedOffer || soldOut || leaving}
            onClick={() =>
              selectedOffer &&
              checkout.mutate(
                { slug, days: selectedOffer.days },
                {
                  onSuccess: ({ url }) => window.location.assign(url),
                  onError: (error) => {
                    if (
                      !error.details.some(
                        ({ code }) => code === "featured_sold_out",
                      )
                    ) {
                      toast.error(error.message);
                    }
                  },
                },
              )
            }
          >
            {leaving ? <Loader2 className="animate-spin" /> : <Rocket />}
            {paidUntil ? "Add days" : "Continue to payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
