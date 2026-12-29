"use client";

import { CompanyLogo } from "@/components/companies/CompanyLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useGetCompanyForEditing,
  useGetCompanyTeam,
} from "@/hooks/company-members";
import { useGetFeaturedStatus } from "@/hooks/featured";
import type { CompanyForEditing } from "@/lib/api/companies";
import { ROLE_LABELS } from "@/lib/company-members";
import { formatFeaturedDate } from "@/lib/featured";
import {
  CompanyEditorTab,
  SettingsTab,
  companyEditorQueryStateKeys,
} from "@/lib/search-params";
import {
  ArrowLeft,
  ArrowUpRight,
  FileText,
  Lock,
  Rocket,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useQueryStates } from "nuqs";
import { CompanyCoverEditor } from "./CompanyCoverEditor";
import { CompanyFeatured } from "./CompanyFeatured";
import { CompanyListingForm } from "./CompanyListingForm";
import { CompanyLogoEditor } from "./CompanyLogoEditor";
import { CompanyTeam } from "./CompanyTeam";

const COMPANIES_TAB_HREF = `/settings?tab=${SettingsTab.COMPANIES}`;

/** Listing and team for one company; the API checks membership. */
export const CompanyEditor = ({ slug }: { slug: string }) => {
  const { data, error, isPending, refetch } = useGetCompanyForEditing(slug);

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link
        href={COMPANIES_TAB_HREF}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Your companies
      </Link>

      {isPending ? (
        <div className="space-y-6">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      ) : error ? (
        <EditorError
          status={error.status}
          message={error.message}
          onRetry={() => refetch()}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <CompanyLogo
                name={data.company.name}
                logoUrl={data.company.logoUrl}
                className="size-12 rounded-xl"
              />
              <div className="flex min-w-0 flex-col gap-1">
                <h1 className="truncate text-2xl font-bold tracking-tight">
                  {data.company.name}
                </h1>
                <div>
                  <Badge
                    variant={data.role === "owner" ? "secondary" : "outline"}
                  >
                    {ROLE_LABELS[data.role]}
                  </Badge>
                </div>
              </div>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/company/${data.company.slug}`}>
                View page
                <ArrowUpRight />
              </Link>
            </Button>
          </div>

          <EditorTabs company={data.company} options={data.options} />
        </div>
      )}
    </div>
  );
};

const TAB_TRIGGER_CLASS =
  "group h-auto shrink-0 gap-2 rounded-full border border-transparent px-3.5 py-2 text-sm font-medium text-muted-foreground shadow-none transition-colors hover:bg-accent/60 hover:text-foreground data-[state=active]:border-border/70 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm";

/**
 * Listing, team and featured, one at a time, with the open tab in the URL.
 * Each tab carries the one fact worth seeing without opening it.
 */
const EditorTabs = ({
  company,
  options,
}: Pick<CompanyForEditing, "company" | "options">) => {
  const [{ tab }, setTab] = useQueryStates(companyEditorQueryStateKeys);
  const { data: team } = useGetCompanyTeam(company.slug);
  const { data: featured } = useGetFeaturedStatus(company.slug);

  const featuredHint = featured?.complimentary
    ? "on"
    : featured?.paidUntil
      ? `until ${formatFeaturedDate(featured.paidUntil)}`
      : null;

  const tabs = [
    {
      id: CompanyEditorTab.LISTING,
      title: "Listing",
      icon: FileText,
      hint: null,
    },
    {
      id: CompanyEditorTab.TEAM,
      title: "Team",
      icon: Users,
      hint: team ? String(team.members.length) : null,
    },
    {
      id: CompanyEditorTab.FEATURED,
      title: "Featured",
      icon: Rocket,
      hint: featuredHint,
    },
  ];

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => setTab({ tab: value as CompanyEditorTab })}
    >
      <TabsList className="scrollbar-hide mb-4 flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-none bg-transparent p-0">
        {tabs.map(({ id, title, icon: Icon, hint }) => (
          <TabsTrigger key={id} value={id} className={TAB_TRIGGER_CLASS}>
            <Icon
              className="size-4 group-data-[state=active]:text-primary"
              aria-hidden="true"
            />
            {title}
            {hint && (
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[11px] font-medium leading-none text-muted-foreground">
                {hint}
              </span>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value={CompanyEditorTab.TEAM} className="mt-0">
        <CompanyTeam slug={company.slug} companyName={company.name} />
      </TabsContent>
      {/* Stays mounted so unsaved edits survive a look at another tab. */}
      <TabsContent
        value={CompanyEditorTab.LISTING}
        forceMount
        className="mt-0 space-y-6 data-[state=inactive]:hidden"
      >
        <CompanyLogoEditor company={company} />
        <CompanyCoverEditor company={company} />
        <CompanyListingForm
          // A different company (or a reload after leaving) starts fresh.
          key={company.slug}
          company={company}
          options={options}
        />
      </TabsContent>
      <TabsContent value={CompanyEditorTab.FEATURED} className="mt-0">
        <CompanyFeatured slug={company.slug} companyName={company.name} />
      </TabsContent>
    </Tabs>
  );
};

const EditorError = ({
  status,
  message,
  onRetry,
}: {
  status?: number;
  message: string;
  onRetry: () => void;
}) => {
  const title =
    status === 403
      ? "You're not on this company's team"
      : status === 404
        ? "Company not found"
        : "Couldn't load this company";
  const description =
    status === 403
      ? "Only the owner and editors can edit a listing. Ask the owner for an invitation, or claim the company from its page if nobody owns it."
      : status === 404
        ? "It may have been removed from the directory."
        : message;

  return (
    <Container variant="static">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Lock />
          </EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          {status === 403 || status === 404 ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={COMPANIES_TAB_HREF}>Back to your companies</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={onRetry}>
              Try again
            </Button>
          )}
        </EmptyContent>
      </Empty>
    </Container>
  );
};
