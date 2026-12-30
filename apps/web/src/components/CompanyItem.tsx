import { cn } from "@/lib/utils";
import { type Company, getCategoryList } from "@tech-companies-portugal/core";
import { ArrowRight, BadgeCheck, MapPin } from "lucide-react";
import Link from "next/link";
import React from "react";
import { Badge } from "./ui/badge";

type CompanyItemProps = {
  company: Company;
  className?: string;
  hideViewProfile?: boolean;
  preview?: boolean;
};

export default function CompanyItem({
  className,
  company: {
    name,
    description,
    locations,
    categories,
    slug,
    isFeatured,
    isClaimed,
    logoUrl,
  },
  hideViewProfile = false,
  preview = false,
}: CompanyItemProps) {
  const cardClassName = cn(
    "group relative flex flex-col rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-28px_oklch(0.3_0.04_40/0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:p-5",
    isFeatured
      ? "border-primary/20 bg-accent/65 hover:border-primary/35"
      : "border-border/70 bg-card hover:border-primary/25",
    className,
  );

  const content = (
    <>
      {isFeatured && (
        <div className="absolute -top-2.5 left-4">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary-foreground shadow-sm">
            Featured
          </span>
        </div>
      )}

      <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-background text-sm font-bold text-primary sm:size-14">
            {logoUrl ? (
              <img
                className="size-full rounded-xl bg-card object-contain p-1"
                src={logoUrl}
                alt={name}
                width={56}
                height={56}
              />
            ) : (
              name.charAt(0)
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-semibold tracking-tight transition-colors group-hover:text-primary sm:text-lg">
                {name}
              </h3>
              {isClaimed && <VerifiedBadge />}
              <Categories categories={categories || []} />
            </div>
            <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
            <Locations locations={locations || []} max={MAX_CARD_LOCATIONS} />
          </div>
        </div>

        {!hideViewProfile && (
          <span className="ml-15 inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary transition-all sm:ml-0 sm:self-center">
            View company
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        )}
      </div>
    </>
  );

  if (preview) return <div className={cardClassName}>{content}</div>;

  return (
    <Link
      className={cardClassName}
      data-testid="company-item"
      aria-label={`View details for ${name}`}
      href={`/company/${slug}`}
    >
      {content}
    </Link>
  );
}

/** Added recently: a quiet dot and word, not another pill. */
export const VerifiedBadge = ({ className }: { className?: string }) => {
  return (
    <Badge
      variant="outline"
      title="Claimed by the company: the listing is kept up to date by its team"
      className={cn(
        "gap-1 rounded-md border-emerald-600/30 bg-card px-2 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-700 dark:text-emerald-400",
        className,
      )}
    >
      <BadgeCheck className="size-3" aria-hidden />
      Verified
    </Badge>
  );
};

/** Cities a list card shows before "+N"; the company page shows them all. */
const MAX_CARD_LOCATIONS = 3;

export const Locations = ({
  locations,
  max,
}: {
  locations: string[];
  /** Show only the first `max` cities, then "+N". All of them by default. */
  max?: number;
}) => {
  const shown = max ? locations.slice(0, max) : locations;
  const hidden = locations.length - shown.length;

  return (
    <div
      className="flex flex-wrap items-center gap-1 text-xs leading-none text-muted-foreground"
      title={hidden > 0 ? locations.join(", ") : undefined}
    >
      <MapPin className="size-3 shrink-0 text-primary" />
      {shown.map((location, index) => {
        return (
          <React.Fragment key={location}>
            <span className="text-nowrap">{location}</span>
            {index !== shown.length - 1 && (
              <span className="text-border">&#8226;</span>
            )}
          </React.Fragment>
        );
      })}
      {hidden > 0 && (
        <span className="ml-0.5 text-nowrap font-medium">
          +{hidden}
          <span className="sr-only">
            {" "}
            more: {locations.slice(max).join(", ")}
          </span>
        </span>
      )}
    </div>
  );
};

export const Categories = ({
  categories,
}: {
  categories: string[] | string;
}) => {
  const categoriesArray = getCategoryList(categories);

  return (
    <div className="flex flex-wrap items-center gap-1">
      {categoriesArray.map((category) => (
        <Badge
          key={category}
          variant="secondary"
          className="rounded-md px-2 py-0.5 text-[10px] font-semibold tracking-wide"
        >
          {category}
        </Badge>
      ))}
    </div>
  );
};
