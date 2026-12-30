"use client";

import { CompanyLogo } from "@/components/companies/CompanyLogo";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import { useAcceptInvitation, useGetInvitation } from "@/hooks/invitations";
import {
  companyEditorHref,
  formatInvitationExpiry,
} from "@/lib/company-members";
import { useSession } from "@/lib/contexts/SessionContext";
import { Loader2, MailX } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { toast } from "sonner";

const Card = ({ children }: { children: ReactNode }) => (
  <Container
    variant="static"
    className="overflow-hidden border-primary/15 bg-card p-7 shadow-[0_24px_60px_-36px_oklch(0.3_0.04_40/0.45)]"
  >
    <div className="flex flex-col items-center gap-5 text-center">
      {children}
    </div>
  </Container>
);

export const InvitationView = ({ invitationId }: { invitationId: string }) => {
  const router = useRouter();
  const { userId, isLoading: isSessionLoading } = useSession();
  const {
    data: invitation,
    isPending,
    isError,
  } = useGetInvitation(invitationId, isSessionLoading ? null : userId);

  const { mutate: acceptInvitation, isPending: isAccepting } =
    useAcceptInvitation({
      onSuccess: ({ companySlug }) => {
        toast.success(`You're now an editor of ${invitation?.company.name}`);
        router.push(companyEditorHref(companySlug));
      },
      onError: (error) => toast.error(error.message),
    });

  if (isSessionLoading || (userId && isPending)) {
    return <Skeleton className="h-72 w-full rounded-2xl" />;
  }

  if (!userId) {
    const signInHref = `/login?next=${encodeURIComponent(`/invite/${invitationId}`)}`;
    return (
      <Card>
        <h1 className="text-xl font-bold tracking-tight">
          Sign in to view your invitation
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Use the account with the email address that received the invitation.
        </p>
        <Button className="w-full" asChild>
          <Link href={signInHref}>Sign in</Link>
        </Button>
      </Card>
    );
  }

  if (isError || !invitation) {
    return (
      <Card>
        <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <MailX className="size-6" aria-hidden />
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-xl font-bold tracking-tight">
            This invitation is unavailable
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Check that you&apos;re signed in with the verified email address
            that received the invitation. If it has expired, ask the company
            owner to resend it.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/">Explore companies</Link>
        </Button>
      </Card>
    );
  }

  const { company } = invitation;

  return (
    <Card>
      <CompanyLogo
        name={company.name}
        logoUrl={company.logoUrl}
        className="size-14 rounded-2xl text-lg"
      />
      <div className="flex flex-col gap-2">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
          Team invitation
        </p>
        <h1 className="text-2xl font-bold tracking-[-0.035em]">
          You&apos;ve been invited to edit {company.name}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Sent to <span className="text-foreground">{invitation.email}</span> ·{" "}
          {formatInvitationExpiry(invitation.expiresAt).toLowerCase()}
        </p>
      </div>

      <Button
        className="w-full"
        disabled={isAccepting}
        onClick={() => acceptInvitation({ invitationId })}
      >
        {isAccepting ? <Loader2 className="animate-spin" /> : null}
        Accept and join as editor
      </Button>

      <Link
        href={`/company/${company.slug}`}
        className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        View {company.name} in the directory
      </Link>
    </Card>
  );
};
