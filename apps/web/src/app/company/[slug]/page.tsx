import { Categories, Locations, VerifiedBadge } from "@/components/CompanyItem";
import { CopyUrlButton } from "@/components/CopyUrlButton";
import { JsonLdScript } from "@/components/JsonLdScript";
import { LinkUrlButton } from "@/components/LinkUrlButton";
import { PageBreadcrumb } from "@/components/PageBreadcrumb";
import { RelatedCompaniesCarousel } from "@/components/RelatedCompaniesCarousel";
import { CompanyCover } from "@/components/companies/CompanyCover";
import { CompanyMemberActions } from "@/components/companies/CompanyMemberActions";
import {
  ClaimCompanyStrip,
  FeatureCompanyButton,
  FeaturedPaymentWatcher,
} from "@/components/featured/CompanyCallouts";
import { Container } from "@/components/ui/container";
import {
  generateBreadcrumbJsonLd,
  generateCompanyJsonLd,
  generateJsonLdGraph,
} from "@/lib/json-ld";
import { isRemoteLocation } from "@/lib/locations";
import {
  APP_URL,
  defaultMetadata,
  defaultOpenGraphMetadata,
  defaultTwitterMetadata,
} from "@/lib/metadata";
import { getParsedCompanyBySlug } from "@/lib/parser/companies";
import { getRelatedCompanies } from "@/lib/related-companies";
import type { NextParams } from "@/lib/types";
import { getParsedCompaniesData } from "@tech-companies-portugal/core/server";
import {
  ArrowRight,
  Briefcase,
  Facebook,
  Globe,
  Instagram,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next/types";
import { Suspense } from "react";

// force generation on demand for paths not known at build time
// export const dynamicParams = true;

export async function generateStaticParams() {
  const companies = await getParsedCompaniesData();

  return companies.companies.map((company) => ({ slug: company.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: NextParams<{ slug: string }>;
}): Promise<Metadata | undefined> {
  const { slug } = await params;

  const company = await getParsedCompanyBySlug(slug);

  if (!company) {
    return;
  }

  const title = `${company.name} | Tech Company in Portugal`;
  // The listing's own line is often a few words: add where the company is,
  // so the search result says more than the title already does.
  const places = company.locations
    .filter((location) => !isRemoteLocation(location))
    .slice(0, 3)
    .join(", ");
  const description = [
    company.description.trim().replace(/\.?$/, "."),
    places
      ? `${company.name} is a tech company in ${places}, Portugal.`
      : `${company.name} is a tech company in Portugal.`,
    "Website, careers and similar companies.",
  ].join(" ");
  const keywords = `${company.name}, Tech Company, Careers, Portugal`;

  const metadata: Metadata = {
    ...defaultMetadata,
    title,
    description,
    keywords,
    alternates: {
      canonical: `${APP_URL}/company/${slug}`,
    },
    openGraph: {
      ...defaultOpenGraphMetadata,
      title,
      description,
      url: `${APP_URL}/company/${slug}`,
    },
    twitter: {
      ...defaultTwitterMetadata,
      title,
      description,
    },
  };

  return metadata;
}

export default async function CompanyPage({
  params,
}: {
  params: NextParams<{ slug: string }>;
}) {
  const { slug } = await params;

  const { companies } = await getParsedCompaniesData();

  const company = companies.find((c) => c.slug === slug);

  if (!company) {
    notFound();
  }

  const relatedCompanies = getRelatedCompanies(company, companies);
  // Only a paid placement has an end date.
  const isHandPicked = !!company.isFeatured && !company.featuredUntil;

  const companyJsonLd = generateCompanyJsonLd(company);
  const breadcrumbJsonLd = generateBreadcrumbJsonLd([
    { name: "Home", url: APP_URL },
    { name: company.name, url: `${APP_URL}/company/${slug}` },
  ]);

  return (
    <div className="container mx-auto flex w-full max-w-7xl flex-1 items-start justify-center px-4 py-8">
      <JsonLdScript
        graph={generateJsonLdGraph(companyJsonLd, breadcrumbJsonLd)}
      />
      <div className="flex-col gap-2 flex justify-start w-full">
        <PageBreadcrumb
          items={[{ label: "Home", href: "/" }, { label: company.name }]}
        />
        <Container
          variant="static"
          className="flex-1 space-y-6 px-4 sm:px-8 py-8"
        >
          <CompanyCover
            slug={company.slug}
            coverUrl={company.coverUrl}
            brandColor={company.brandColor}
            className="-mx-4 -mt-8 rounded-t-2xl sm:-mx-8"
          />
          <div className="relative -mt-14 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-card bg-linear-to-br from-primary/10 to-primary/5 text-primary font-bold text-lg shrink-0 ring-4 ring-card">
                  {company.logoUrl ? (
                    <img
                      className="size-full rounded-lg object-cover bg-white"
                      src={company.logoUrl}
                      alt={company.name}
                      width={48}
                      height={48}
                    />
                  ) : (
                    company.name.charAt(0)
                  )}
                </div>
                <h1 className="text-2xl font-bold tracking-tight">
                  {company.name}
                </h1>
                {company.isClaimed && <VerifiedBadge />}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <CompanyMemberActions
                  slug={company.slug}
                  isClaimed={!!company.isClaimed}
                />
                {!isHandPicked && (
                  <FeatureCompanyButton
                    slug={company.slug}
                    name={company.name}
                    featuredUntil={company.featuredUntil ?? null}
                  />
                )}
                {/* Reads `?featured=success` from the URL. */}
                <Suspense fallback={null}>
                  <FeaturedPaymentWatcher
                    slug={company.slug}
                    name={company.name}
                  />
                </Suspense>
                <CopyUrlButton />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-start gap-4">
              <Locations locations={company.locations} />
              <Categories categories={company.categories} />
            </div>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            {company.description}
          </p>
          <div className="flex flex-wrap items-center justify-start gap-3">
            <LinkUrlButton
              url={company.websiteUrl}
              icon={<Globe size={14} />}
              label="Website"
              companyName={company.name}
            />

            <LinkUrlButton
              url={company.careersUrl}
              icon={<Briefcase size={14} />}
              label="Careers"
              companyName={company.name}
            />
            <LinkUrlButton
              url={company.githubUrl}
              icon={
                <svg aria-hidden="true" className="h-6 w-4" viewBox="0 0 24 24">
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
              }
              label="GitHub"
              companyName={company.name}
            />
            <LinkUrlButton
              url={company.instagramUrl}
              icon={<Instagram size={14} />}
              label="Instagram"
              companyName={company.name}
            />
            <LinkUrlButton
              url={company.facebookUrl}
              icon={<Facebook size={14} />}
              label="Facebook"
              companyName={company.name}
            />
          </div>
          <ClaimCompanyStrip
            slug={company.slug}
            name={company.name}
            isClaimed={!!company.isClaimed}
          />
        </Container>

        {relatedCompanies.length > 0 && (
          <div className="mt-6 flex flex-col">
            <RelatedCompaniesCarousel
              relatedCompanies={relatedCompanies}
              title="Related Companies"
            />
          </div>
        )}

        <Link
          href="/"
          className="group flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium text-primary transition-colors hover:text-primary/80"
        >
          Explore all companies
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}
