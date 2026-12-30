import CompanyItem from "@/components/CompanyItem";
import { FeaturedPrice } from "@/components/featured/FeaturedPrice";
import { Button } from "@/components/ui/button";
import { FEATURED_PERKS } from "@/lib/featured";
import { isRemoteLocation } from "@/lib/locations";
import {
  APP_URL,
  defaultOpenGraphMetadata,
  defaultTwitterMetadata,
} from "@/lib/metadata";
import { MAX_PAID_FEATURED_COMPANIES } from "@tech-companies-portugal/core";
import type { Company } from "@tech-companies-portugal/core";
import { getParsedCompaniesData } from "@tech-companies-portugal/core/server";
import { ArrowRight, Check, Rocket } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next/types";

const title = "Get featured | Tech Companies Portugal";
const description =
  "Feature your company at the top of Portugal's tech company directory: one payment, no subscription, no account needed.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${APP_URL}/get-featured` },
  openGraph: {
    ...defaultOpenGraphMetadata,
    title,
    description,
    url: `${APP_URL}/get-featured`,
  },
  twitter: { ...defaultTwitterMetadata, title, description },
};

const STEPS = [
  "Find the company in the directory and open its page.",
  "Choose Feature, pick an available duration and pay with any email.",
  "It moves to the top after payment. Buy again any time to add days.",
];

/** Sample data for the preview cards: no real company is shown as featured. */
const previewCompany = (isFeatured: boolean, category: string): Company => ({
  slug: isFeatured ? "your-company" : "another-company",
  name: isFeatured ? "Your company" : "Another company",
  description: isFeatured
    ? "Your description, first in line for everyone browsing the directory."
    : "A regular listing, in alphabetical order below the featured ones.",
  websiteUrl: "",
  careersUrl: "",
  githubUrl: "",
  categories: [category],
  locations: ["Lisboa"],
  isFeatured,
});

export default async function GetFeaturedPage() {
  const { companies, availableCategories, availableLocations } =
    await getParsedCompaniesData();

  // Only what the directory knows for sure; traffic figures come later.
  const stats = [
    { value: companies.length, label: "Companies" },
    {
      value: availableLocations.filter(
        (location) => !isRemoteLocation(location),
      ).length,
      label: "Cities and regions",
    },
    { value: availableCategories.length, label: "Sectors" },
  ];

  const sampleCategory = availableCategories[0] ?? "Technology";

  return (
    <div className="container mx-auto max-w-2xl px-4 py-10">
      <div className="mb-8">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Get featured
        </p>
        <h1 className="mb-3 text-3xl font-bold tracking-tight text-foreground">
          Get your company in front of Portugal&apos;s tech scene
        </h1>
        <p className="text-sm text-muted-foreground">
          People browse the directory to discover tech companies across
          Portugal. A featured company is the first thing they see.
        </p>
        <dl className="mt-6 grid grid-cols-3 gap-3">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-border/70 bg-card p-4"
            >
              <dd className="text-2xl font-bold tracking-tight">
                {stat.value}
              </dd>
              <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            </div>
          ))}
        </dl>
      </div>

      <figure className="mb-6">
        <figcaption className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          How it looks in the directory
        </figcaption>
        {/* The real card component with sample data: shown, not usable. */}
        <div
          inert
          aria-hidden="true"
          className="pointer-events-none select-none space-y-2.5 rounded-2xl border border-dashed border-border bg-background/60 p-3 sm:p-4"
        >
          <CompanyItem preview company={previewCompany(true, sampleCategory)} />
          <div className="opacity-45">
            <CompanyItem
              preview
              company={previewCompany(false, sampleCategory)}
            />
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Featured companies sit above everyone else, highlighted, on the home
          page and on their category and city pages.
        </p>
      </figure>

      <section
        aria-labelledby="feature-title"
        className="rounded-2xl border border-primary/25 bg-accent/60 p-6 sm:p-8"
      >
        <div className="mb-5 flex items-start gap-4">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"
          >
            <Rocket className="size-5" />
          </span>
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
              One payment · no account needed
            </span>
            <h2 id="feature-title" className="text-lg font-semibold">
              Feature your company
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              No subscription and nothing to cancel. The directory has{" "}
              {MAX_PAID_FEATURED_COMPANIES} paid Featured spots.
            </p>
          </div>
        </div>

        <div className="mb-5 sm:pl-14">
          <FeaturedPrice />
        </div>

        <ul className="mb-6 space-y-2 sm:pl-14">
          {FEATURED_PERKS.map((perk) => (
            <li key={perk} className="flex items-start gap-2 text-sm">
              <Check className="mt-0.5 size-4 shrink-0 text-primary" />
              {perk}
            </li>
          ))}
        </ul>

        <ol className="mb-6 space-y-3 sm:pl-14">
          {STEPS.map((step, index) => (
            <li key={step} className="flex items-start gap-3 text-sm">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-background text-[11px] font-semibold text-primary ring-1 ring-primary/20">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:pl-14">
          <Button className="group" asChild>
            <Link href="/">
              Find your company
              <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Button>
          <p className="text-xs text-muted-foreground">
            Not listed yet?{" "}
            <Link href="/submit" className="text-primary hover:underline">
              Submit it first
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
