"use client";

import { FeatureCompanyDialog } from "@/components/featured/FeatureCompanyDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetFeaturedStatus } from "@/hooks/featured";
import { formatFeaturedDate, formatFeaturedPrice } from "@/lib/featured";
import { Rocket } from "lucide-react";

/**
 * The "Featured" card in the company editor: the current placement, and the
 * same dialog anyone gets from the company's public page.
 */
export const CompanyFeatured = ({
  slug,
  companyName,
}: {
  slug: string;
  companyName: string;
}) => {
  const { data, isPending, error } = useGetFeaturedStatus(slug);

  if (isPending) return <Skeleton className="h-32 w-full" />;
  if (error) return null;

  const summary = data.complimentary
    ? "Featured by the directory, free of charge. Nothing to buy."
    : data.paidUntil
      ? `Featured until ${formatFeaturedDate(data.paidUntil)}. Anyone can add days, you included.`
      : data.offer
        ? `Top of the directory, its category and city pages: ${formatFeaturedPrice(data.offer)} for ${data.offer.days} days. One payment, no subscription.`
        : "Featured placement isn't on sale right now.";

  return (
    <Container variant="static" className="space-y-4 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-md flex items-center gap-2">
            <Rocket className="size-4 text-primary" />
            Featured
          </h2>
          <p className="text-xs text-muted-foreground">{summary}</p>
        </div>
        {(data.complimentary || data.paidUntil) && (
          <Badge variant="secondary">Featured</Badge>
        )}
      </div>

      {!data.complimentary && data.offer && (
        <FeatureCompanyDialog
          slug={slug}
          companyName={companyName}
          status={data}
          trigger={
            <Button size="sm" variant={data.paidUntil ? "outline" : "default"}>
              <Rocket />
              {data.paidUntil ? "Add days" : "Get featured"}
            </Button>
          }
        />
      )}
    </Container>
  );
};
