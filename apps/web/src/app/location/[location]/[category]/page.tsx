import { AccentHeading } from "@/components/AccentHeading";
import CompaniesList from "@/components/CompaniesList";
import { CompaniesListSkeleton } from "@/components/CompaniesListSkeleton";
import { JsonLdScript } from "@/components/JsonLdScript";
import { PageBreadcrumb } from "@/components/PageBreadcrumb";
import { RelatedLinks } from "@/components/RelatedLinks";
import {
  MIN_COMPANIES_PER_CATEGORY_LOCATION,
  categoryLocationHeadingParts,
  categoryLocationPageDescription,
  categoryLocationPageTitle,
  categoryLocationPath,
  filterByCategoryLocation,
  getCategoryLocations,
} from "@/lib/category-locations";
import {
  generateBreadcrumbJsonLd,
  generateItemListJsonLd,
  generateJsonLdGraph,
} from "@/lib/json-ld";
import { isRemoteLocation, presenceIn } from "@/lib/locations";
import {
  APP_URL,
  defaultMetadata,
  defaultOpenGraphMetadata,
  defaultTwitterMetadata,
} from "@/lib/metadata";
import type { NextParams } from "@/lib/types";
import { decodeCategoryParam } from "@/lib/utils";
import { normalizeText } from "@tech-companies-portugal/core";
import { getParsedCompaniesData } from "@tech-companies-portugal/core/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

type Params = NextParams<{ location: string; category: string }>;

const readParams = async (params: Params) => {
  const { location, category } = await params;
  return {
    location: decodeURIComponent(location),
    category: decodeCategoryParam(category),
  };
};

/** Null when the pair is too thin for its own page. */
const loadPage = async (params: Params) => {
  const { location, category } = await readParams(params);
  const { companies } = await getParsedCompaniesData();
  const filtered = filterByCategoryLocation(companies, category, location);

  if (filtered.length < MIN_COMPANIES_PER_CATEGORY_LOCATION) return null;

  return { location, category, companies: filtered, all: companies };
};

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const page = await loadPage(params);
  if (!page) return { robots: { index: false } };

  const { category, location, companies } = page;
  const title = categoryLocationPageTitle(category, location);
  const description = categoryLocationPageDescription(
    category,
    location,
    companies.length,
  );
  const name = normalizeText(category);
  const url = `${APP_URL}${categoryLocationPath(category, location)}`;

  return {
    ...defaultMetadata,
    title,
    description,
    keywords: `${name} companies ${location}, ${name} jobs ${location}, ${name} startups ${location}, tech companies ${location}`,
    alternates: { canonical: url },
    openGraph: { ...defaultOpenGraphMetadata, title, description, url },
    twitter: { ...defaultTwitterMetadata, title, description },
  } satisfies Metadata;
}

export async function generateStaticParams() {
  const { companies } = await getParsedCompaniesData();

  return getCategoryLocations(companies).map(({ location, category }) => ({
    location,
    category,
  }));
}

export default async function CategoryLocationPage({
  params,
}: {
  params: Params;
}) {
  const page = await loadPage(params);
  if (!page) notFound();

  const { category, location, companies, all } = page;
  const name = normalizeText(category);
  const isRemote = isRemoteLocation(location);
  const title = categoryLocationPageTitle(category, location);
  const locationUrl = `/location/${encodeURIComponent(location)}`;
  const categoryUrl = `/category/${encodeURIComponent(category)}`;

  const pairs = getCategoryLocations(all);
  const otherCategoriesHere = pairs
    .filter((pair) => pair.location === location && pair.category !== category)
    .slice(0, 12);
  const sameCategoryElsewhere = pairs
    .filter((pair) => pair.category === category && pair.location !== location)
    .slice(0, 12);

  const breadcrumbJsonLd = generateBreadcrumbJsonLd([
    { name: "Home", url: APP_URL },
    { name: location, url: `${APP_URL}${locationUrl}` },
    { name, url: `${APP_URL}${categoryLocationPath(category, location)}` },
  ]);

  return (
    <section className="relative mx-auto flex w-full max-w-6xl flex-1 px-4 py-3">
      <JsonLdScript
        graph={generateJsonLdGraph(
          generateItemListJsonLd(companies, title),
          breadcrumbJsonLd,
        )}
      />
      <div className="flex w-full flex-col">
        <PageBreadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: location, href: locationUrl },
            { label: name },
          ]}
        />
        <div className="mb-7 flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-primary" />
            <span className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
              {companies.length} Companies
            </span>
          </div>

          <AccentHeading
            {...categoryLocationHeadingParts(category, location)}
          />

          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {name} startups, scaleups and global teams {presenceIn(location)}.
            See also{" "}
            <a href={categoryUrl} className="text-primary hover:underline">
              all {name} companies in Portugal
            </a>{" "}
            or{" "}
            <a href={locationUrl} className="text-primary hover:underline">
              {isRemote
                ? "every remote tech company"
                : `every tech company in ${location}`}
            </a>
            .
          </p>
        </div>

        <div className="mb-12 flex w-full flex-col gap-4">
          <Suspense fallback={<CompaniesListSkeleton />}>
            <CompaniesList allCompanies={companies} isDedicatedPage />
          </Suspense>

          <div className="mt-6 flex flex-col gap-6">
            <RelatedLinks
              title={isRemote ? "More remote companies" : `More in ${location}`}
              links={otherCategoriesHere.map((pair) => ({
                href: categoryLocationPath(pair.category, location),
                label: normalizeText(pair.category),
                count: pair.count,
              }))}
            />
            <RelatedLinks
              title={`${name} elsewhere`}
              links={sameCategoryElsewhere.map((pair) => ({
                href: categoryLocationPath(category, pair.location),
                label: pair.location,
                count: pair.count,
              }))}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
