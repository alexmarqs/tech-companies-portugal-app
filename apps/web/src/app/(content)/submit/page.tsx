import { SubmitCompanyForm } from "@/components/submit/SubmitCompanyForm";
import {
  APP_URL,
  defaultOpenGraphMetadata,
  defaultTwitterMetadata,
} from "@/lib/metadata";
import { getParsedCompaniesData } from "@tech-companies-portugal/core/server";
import type { Metadata } from "next/types";

const title = "Submit a company | Tech Companies Portugal";
const description =
  "Suggest a tech company with a presence in Portugal for the directory.";

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: `${APP_URL}/submit`,
  },
  openGraph: {
    ...defaultOpenGraphMetadata,
    title,
    description,
    url: `${APP_URL}/submit`,
  },
  twitter: {
    ...defaultTwitterMetadata,
    title,
    description,
  },
};

export default async function SubmitPage() {
  const { availableCategories, availableLocations } =
    await getParsedCompaniesData();

  return (
    <div className="container mx-auto max-w-2xl px-4 py-10">
      <div className="mb-8 border-b border-border/60 pb-8">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Submit a company
        </p>
        <h1 className="mb-3 text-3xl font-bold tracking-tight text-foreground">
          Know a company we&apos;re missing?
        </h1>
        <p className="text-sm text-muted-foreground">
          Tell us about a tech company with a presence in Portugal.
        </p>
      </div>

      <SubmitCompanyForm
        categories={availableCategories}
        locations={availableLocations}
      />
    </div>
  );
}
