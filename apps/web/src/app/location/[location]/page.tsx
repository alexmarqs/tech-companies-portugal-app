import { AccentHeading } from "@/components/AccentHeading";
import CompaniesList from "@/components/CompaniesList";
import { CompaniesListSkeleton } from "@/components/CompaniesListSkeleton";
import { JsonLdScript } from "@/components/JsonLdScript";
import { PageBreadcrumb } from "@/components/PageBreadcrumb";
import { RelatedLinks } from "@/components/RelatedLinks";
import {
  categoryLocationPath,
  getCategoryLocations,
} from "@/lib/category-locations";
import {
  generateBreadcrumbJsonLd,
  generateItemListJsonLd,
  generateJsonLdGraph,
} from "@/lib/json-ld";
import {
  isRemoteLocation,
  locationHeadingParts,
  locationPageDescription,
  locationPageHeading,
  locationPageIntro,
  locationPageTitle,
} from "@/lib/locations";
import {
  APP_URL,
  defaultMetadata,
  defaultOpenGraphMetadata,
  defaultTwitterMetadata,
} from "@/lib/metadata";
import type { NextParams } from "@/lib/types";
import { normalizeText } from "@tech-companies-portugal/core";
import { getParsedCompaniesData } from "@tech-companies-portugal/core/server";
import type { Metadata } from "next";
import { Suspense } from "react";

export async function generateMetadata({
  params,
}: {
  params: NextParams<{ location: string }>;
}): Promise<Metadata> {
  const { location: locationParam } = await params;

  const location = decodeURIComponent(locationParam);

  const title = locationPageTitle(location);
  const description = locationPageDescription(location);
  const keywords = `${locationPageHeading(location).toLowerCase()}, ${location} software companies, ${location} startups, tech companies portugal`;

  const metadata = {
    ...defaultMetadata,
    title,
    description,
    keywords,
    alternates: {
      canonical: `${APP_URL}/location/${location}`,
    },
    openGraph: {
      ...defaultOpenGraphMetadata,
      title,
      description,
      url: `${APP_URL}/location/${location}`,
    },
    twitter: {
      ...defaultTwitterMetadata,
      title,
      description,
    },
  } satisfies Metadata;

  return metadata;
}

export async function generateStaticParams() {
  const { availableLocations } = await getParsedCompaniesData();

  return availableLocations.map((location) => ({
    location,
  }));
}

export default async function LocationPage({
  params,
}: {
  params: NextParams<{ location: string }>;
}) {
  const { location: locationParam } = await params;

  const location = decodeURIComponent(locationParam);

  const headingParts = locationHeadingParts(location);

  const { companies } = await getParsedCompaniesData();

  const filteredCompanies = companies.filter((company) =>
    company.locations.includes(location),
  );

  const categoriesHere = getCategoryLocations(companies).filter(
    (pair) => pair.location === location,
  );

  const itemListJsonLd = generateItemListJsonLd(
    filteredCompanies,
    locationPageTitle(location),
  );
  const breadcrumbJsonLd = generateBreadcrumbJsonLd([
    { name: "Home", url: APP_URL },
    {
      name: location,
      url: `${APP_URL}/location/${encodeURIComponent(location)}`,
    },
  ]);

  return (
    <section className="relative mx-auto flex w-full max-w-6xl flex-1 px-4 py-3">
      <JsonLdScript
        graph={generateJsonLdGraph(itemListJsonLd, breadcrumbJsonLd)}
      />
      <div className="flex w-full flex-col">
        <PageBreadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Locations" },
            { label: location },
          ]}
        />
        <div className="mb-7 flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-primary" />
            <span className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
              {filteredCompanies.length}{" "}
              {filteredCompanies.length === 1 ? "Company" : "Companies"}
            </span>
          </div>

          <AccentHeading {...headingParts} />

          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {locationPageIntro(location)}
          </p>
        </div>

        <div className="mb-6">
          <RelatedLinks
            title={
              isRemoteLocation(location)
                ? "Remote by sector"
                : `By sector in ${location}`
            }
            links={categoriesHere.map((pair) => ({
              href: categoryLocationPath(pair.category, location),
              label: normalizeText(pair.category),
              count: pair.count,
            }))}
          />
        </div>

        <div className="mb-12 flex w-full flex-col gap-4">
          <Suspense fallback={<CompaniesListSkeleton />}>
            <CompaniesList allCompanies={filteredCompanies} isDedicatedPage />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
