"use client";

import { CompanyLogo } from "@/components/companies/CompanyLogo";
import { ClaimCompanyDialog } from "@/components/companies/CompanyMemberActions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetUserCompanies } from "@/hooks/company-members";
import { useGetUserSubmissions } from "@/hooks/submissions";
import type {
  UserCompanies,
  UserCompanyClaim,
  UserCompanyMembership,
  UserSubmission,
} from "@/lib/api/users";
import { ROLE_LABELS, companyEditorHref } from "@/lib/company-members";
import {
  type SubmissionStatusTone,
  getSubmissionClaim,
  getSubmissionStatus,
} from "@/lib/company-submissions";
import { CompanyEditorTab } from "@/lib/search-params";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CircleCheck,
  Clock,
  Ellipsis,
  Pencil,
  Plus,
  Rocket,
  Send,
  Users,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

// Browser locale and time zone: the data loads client-side, so no hydration.
const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
});

const formatDate = (value: string) => dateFormatter.format(new Date(value));

export const CompanySettings = () => {
  const { data: userCompanies, isPending: isCompaniesPending } =
    useGetUserCompanies();
  const { data: submissions = [], isPending: isSubmissionsPending } =
    useGetUserSubmissions();

  if (isCompaniesPending || isSubmissionsPending) {
    return <Skeleton className="h-40 w-full" />;
  }

  const memberships = userCompanies?.memberships ?? [];
  const pendingClaims = (userCompanies?.claims ?? []).filter(
    (claim) => claim.status === "pending",
  );
  const memberSlugs = new Set(memberships.map(({ company }) => company.slug));
  const claimedSlugs = new Set(
    pendingClaims.map(({ company }) => company.slug),
  );
  // An editor's claim shows on their company's row instead of listing it twice.
  const claims = pendingClaims.filter(
    ({ company }) => !memberSlugs.has(company.slug),
  );

  return (
    <div className="space-y-6">
      <Section
        title="Your companies"
        description="Companies whose listing you can edit."
      >
        {memberships.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Building2 />
              </EmptyMedia>
              <EmptyTitle>No companies yet</EmptyTitle>
              <EmptyDescription>
                Work at a company in the directory? Open its page and claim it.
                Missing from the directory?{" "}
                <Link href="/submit">Submit it</Link>.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline" size="sm" asChild>
                <Link href="/">
                  Browse companies
                  <ArrowRight />
                </Link>
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <ul className="flex flex-col divide-y rounded-md border">
            {memberships.map((membership) => (
              <MembershipItem
                key={membership.company.slug}
                membership={membership}
                hasPendingClaim={claimedSlugs.has(membership.company.slug)}
              />
            ))}
          </ul>
        )}
      </Section>

      {claims.length > 0 && (
        <Section
          title="Pending claims"
          description="Approved claims appear under Your companies."
        >
          <ul className="flex flex-col divide-y rounded-md border">
            {claims.map((claim) => (
              <ClaimItem key={claim.id} claim={claim} />
            ))}
          </ul>
        </Section>
      )}

      <Section
        title="Your submissions"
        description="Companies you suggested while signed in. Reviewed ones stay here for 30 days."
        action={
          <Button size="sm" className="shrink-0" asChild>
            <Link href="/submit">
              <Plus />
              Submit a company
            </Link>
          </Button>
        }
      >
        {submissions.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Send />
              </EmptyMedia>
              <EmptyTitle>No submissions</EmptyTitle>
              <EmptyDescription>
                Know a tech company we&apos;re missing?{" "}
                <Link href="/submit">Submit it</Link> and follow the review
                here.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col divide-y rounded-md border">
            {submissions.map((submission) => (
              <SubmissionItem
                key={submission.id}
                submission={submission}
                userCompanies={userCompanies}
              />
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
};

const Section = ({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) => (
  <Container variant="static" className="space-y-6 p-6">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="space-y-1">
        <h3 className="text-md">{title}</h3>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
    {children}
  </Container>
);

const MembershipItem = ({
  membership: { company, role, joinedAt, memberCount },
  hasPendingClaim,
}: {
  membership: UserCompanyMembership;
  hasPendingClaim: boolean;
}) => (
  <li className="flex items-center justify-between gap-4 p-4">
    <div className="flex min-w-0 items-center gap-3">
      <CompanyLogo name={company.name} logoUrl={company.logoUrl} />
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/company/${company.slug}`}
            className="truncate text-sm font-medium hover:text-primary"
          >
            {company.name}
          </Link>
          <Badge variant={role === "owner" ? "secondary" : "outline"}>
            {ROLE_LABELS[role]}
          </Badge>
          {hasPendingClaim && (
            <StatusBadge tone="pending">Ownership under review</StatusBadge>
          )}
        </div>
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <Users className="size-3" aria-hidden="true" />
            {memberCount === 1 ? "Only you" : `${memberCount} members`}
          </span>
          <span aria-hidden="true" className="hidden sm:inline">
            ·
          </span>
          <span className="whitespace-nowrap">
            Joined {formatDate(joinedAt)}
          </span>
        </p>
      </div>
    </div>
    <div className="flex shrink-0 items-center gap-1">
      <Button variant="outline" size="sm" asChild>
        <Link
          href={companyEditorHref(company.slug)}
          aria-label={`Edit ${company.name}`}
        >
          <Pencil />
          <span className="hidden sm:inline">Edit</span>
        </Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="px-2"
            aria-label={`More options for ${company.name}`}
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={`/company/${company.slug}`}>
              <ArrowUpRight />
              View page
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={companyEditorHref(company.slug, CompanyEditorTab.TEAM)}>
              <Users />
              Team
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link
              href={companyEditorHref(company.slug, CompanyEditorTab.FEATURED)}
            >
              <Rocket />
              Featured
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </li>
);

const ClaimItem = ({ claim }: { claim: UserCompanyClaim }) => (
  <li className="flex items-center gap-3 p-4">
    <CompanyLogo name={claim.company.name} logoUrl={claim.company.logoUrl} />
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={`/company/${claim.company.slug}`}
          className="truncate text-sm font-medium hover:text-primary"
        >
          {claim.company.name}
        </Link>
        <StatusBadge tone="pending">Claim under review</StatusBadge>
      </div>
      <p className="text-xs text-muted-foreground">
        Claimed {formatDate(claim.createdAt)}
      </p>
    </div>
  </li>
);

const SubmissionItem = ({
  submission,
  userCompanies,
}: {
  submission: UserSubmission;
  userCompanies: UserCompanies | undefined;
}) => {
  const status = getSubmissionStatus(submission);
  const claim = getSubmissionClaim(submission, userCompanies);

  return (
    <li className="flex items-center justify-between gap-4 p-4">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          {status.href ? (
            <Link
              href={status.href}
              className="truncate text-sm font-medium hover:text-primary"
            >
              {submission.name}
            </Link>
          ) : (
            <p className="truncate text-sm font-medium">{submission.name}</p>
          )}
          {claim === "pending" ? (
            <StatusBadge tone="pending">Claim under review</StatusBadge>
          ) : (
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          )}
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {submission.websiteUrl.replace(/^https?:\/\//, "")} · submitted{" "}
          {formatDate(submission.createdAt)}
        </p>
      </div>
      {claim === "claimable" && submission.companySlug && (
        <ClaimCompanyDialog
          slug={submission.companySlug}
          name={submission.name}
          isAuthenticated
          trigger={
            <Button
              variant="outline"
              size="sm"
              className="shrink-0"
              aria-label={`Claim ${submission.name}`}
            >
              <BadgeCheck />
              Claim
            </Button>
          }
        />
      )}
    </li>
  );
};

const TONE_CLASSES: Record<SubmissionStatusTone, string> = {
  pending: "text-muted-foreground",
  approved: "border-primary/30 text-primary",
  added: "border-emerald-600/30 text-emerald-700 dark:text-emerald-400",
  rejected: "text-muted-foreground opacity-70",
};

const StatusBadge = ({
  tone,
  children,
}: {
  tone: SubmissionStatusTone;
  children: ReactNode;
}) => (
  <Badge
    variant="outline"
    className={cn("gap-1 font-medium", TONE_CLASSES[tone])}
  >
    {tone === "pending" && <Clock className="size-3" aria-hidden />}
    {tone === "added" && <CircleCheck className="size-3" aria-hidden />}
    {children}
  </Badge>
);
