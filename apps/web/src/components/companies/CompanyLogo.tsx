import { cn } from "@/lib/utils";

/** A company's logo, or its first letter when it has none. */
export const CompanyLogo = ({
  name,
  logoUrl,
  className,
}: {
  name: string;
  logoUrl?: string | null;
  className?: string;
}) => (
  <div
    className={cn(
      "flex size-10 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-background text-sm font-bold text-primary",
      className,
    )}
  >
    {logoUrl ? (
      <img
        className="size-full rounded-[inherit] bg-card object-contain p-0.5"
        src={logoUrl}
        alt=""
        width={40}
        height={40}
      />
    ) : (
      <span aria-hidden>{name.charAt(0)}</span>
    )}
  </div>
);
