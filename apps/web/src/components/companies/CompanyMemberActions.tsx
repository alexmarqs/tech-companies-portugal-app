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
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { useClaimCompany, useGetUserCompanies } from "@/hooks/company-members";
import type { CompanyMemberRole } from "@/lib/api/companies";
import { isLimitReached } from "@/lib/api/internal-client";
import { companyEditorHref } from "@/lib/company-members";
import { useSession } from "@/lib/contexts/SessionContext";
import { PUBLIC_CONTACT_EMAIL } from "@/lib/utils";
import { BadgeCheck, Clock, Loader2, LogIn, Pencil } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, type SubmitEvent, useState } from "react";
import { toast } from "sonner";

/** Where the visitor stands with this company, once it is known. */
export type CompanyRelation =
  | "loading"
  | "member"
  | "pending-claim"
  | "claimable"
  | "claimed-by-others";

/**
 * The page is statically cached, so everything user-specific is read here,
 * client-side. "loading" while the session or the memberships load, so the
 * page never waits on it and never flashes the wrong action.
 */
export const useCompanyRelation = (
  slug: string,
  isClaimed: boolean,
): {
  relation: CompanyRelation;
  /** Null for non-members, and while loading. */
  role: CompanyMemberRole | null;
  /** Editors can have one too, on a company that lost its owner. */
  hasPendingClaim: boolean;
  isAuthenticated: boolean;
} => {
  const { isAuthenticated, isLoading: isSessionLoading } = useSession();

  const { data: userCompanies } = useGetUserCompanies({
    enabled: isAuthenticated,
  });

  const role =
    userCompanies?.memberships.find(
      (membership) => membership.company.slug === slug,
    )?.role ?? null;
  const hasPendingClaim = !!userCompanies?.claims.some(
    (claim) => claim.company.slug === slug && claim.status === "pending",
  );

  const getRelation = (): CompanyRelation => {
    if (isSessionLoading || (isAuthenticated && !userCompanies)) {
      return "loading";
    }
    if (role) return "member";
    if (hasPendingClaim) return "pending-claim";
    return isClaimed ? "claimed-by-others" : "claimable";
  };

  return { relation: getRelation(), role, hasPendingClaim, isAuthenticated };
};

/**
 * Header actions for the visitor's own relation to the company: "Edit
 * listing" for members, or the claim's status. Claiming itself is offered in
 * the page's call-to-action cards.
 */
export const CompanyMemberActions = ({
  slug,
  isClaimed,
}: {
  slug: string;
  isClaimed: boolean;
}) => {
  const { relation } = useCompanyRelation(slug, isClaimed);

  if (relation === "member") {
    return (
      <Button variant="outline" size="sm" asChild>
        <Link href={companyEditorHref(slug)}>
          <Pencil />
          Edit listing
        </Link>
      </Button>
    );
  }

  if (relation === "pending-claim") {
    return (
      <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <Clock className="size-3.5" aria-hidden />
        Your claim is under review
      </p>
    );
  }

  return null;
};

export const ClaimCompanyDialog = ({
  slug,
  name,
  isAuthenticated,
  trigger,
}: {
  slug: string;
  name: string;
  isAuthenticated: boolean;
  trigger: ReactNode;
}) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");

  const { mutate: claimCompany, isPending } = useClaimCompany({
    onSuccess: ({ status }) => {
      setOpen(false);

      if (status === "approved") {
        toast.success(`You're now the owner of ${name}`, {
          description: "Keep the listing up to date and invite your team.",
          action: {
            label: "Edit listing",
            onClick: () => router.push(companyEditorHref(slug)),
          },
        });
        return;
      }

      if (status === "pending") {
        toast.success("Claim submitted", {
          description: "Once approved, it shows up in your settings.",
        });
        return;
      }

      toast.error("Your claim was not approved", {
        description: "Think that's wrong? Contact us.",
      });
    },
    onError: (error) =>
      toast.error(error.message, {
        action:
          isLimitReached(error) && PUBLIC_CONTACT_EMAIL
            ? {
                label: "Email us",
                onClick: () => {
                  window.location.href = `mailto:${PUBLIC_CONTACT_EMAIL}`;
                },
              }
            : undefined,
      }),
  });

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    claimCompany({ slug, note: note.trim() || undefined });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isPending) setOpen(nextOpen);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent onCloseAutoFocus={() => setNote("")}>
        {isAuthenticated ? (
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <BadgeCheck className="size-4 text-primary" />
                Claim {name}
              </DialogTitle>
              <DialogDescription>
                Once approved, you can edit this page and invite your team, and
                it gets a Verified badge.
              </DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor="claim-note">
                Anything that helps us verify{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </FieldLabel>
              <Textarea
                id="claim-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Your role at the company, a work email, a LinkedIn profile…"
                maxLength={1000}
                rows={3}
              />
              <FieldDescription>
                Only read by us when reviewing the claim.
              </FieldDescription>
            </Field>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={isPending}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <BadgeCheck />
                )}
                Claim company
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <BadgeCheck className="size-4 text-primary" />
                Claim {name}
              </DialogTitle>
              <DialogDescription>
                Sign in to request ownership of this listing.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button asChild>
                <Link
                  href={`/login?next=${encodeURIComponent(`/company/${slug}`)}`}
                >
                  <LogIn />
                  Sign in to claim
                </Link>
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
