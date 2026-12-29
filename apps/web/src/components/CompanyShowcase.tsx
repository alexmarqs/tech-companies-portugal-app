import { type ShowcaseCompany, toPyramidRows } from "@/lib/showcase";
import { cn } from "@/lib/utils";
import Link from "next/link";

type CompanyShowcaseProps = {
  companies: ShowcaseCompany[];
};

const DROP_STAGGER_MS = 45;

// A small fixed tilt per logo, so the stack looks dropped rather than drawn.
// Derived from the position: the server and the browser agree on it.
const poseFor = (landingOrder: number) =>
  ({
    "--rot": `${((landingOrder * 37) % 9) - 4}deg`,
    "--dy": "0px",
    "--delay": `${landingOrder * DROP_STAGGER_MS}ms`,
  }) as React.CSSProperties;

/**
 * Company logos that drop into the hero and stack into a pyramid, bottom row
 * first. Featured companies lead the list, so they land last, on the peak.
 * CSS only: one transform animation per logo, no script and no layout work
 * after the first paint. Hidden on phones, where the images are not even
 * fetched (`loading="lazy"` skips images that are not displayed).
 */
export function CompanyShowcase({ companies }: CompanyShowcaseProps) {
  const rows = toPyramidRows(companies);
  if (rows.length === 0) return null;

  const total = rows.reduce((count, row) => count + row.length, 0);
  let placed = 0;

  return (
    <aside
      // Tablet and up: on a phone it would push the list a screen down.
      className="hidden w-full min-w-0 md:block lg:justify-self-end"
      aria-label="Companies in the directory"
    >
      <ul
        className={cn(
          "relative mx-auto flex w-fit flex-col items-center overflow-clip px-4 pb-3 pt-2 [overflow-clip-margin:4rem]",
          "after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-gradient-to-r after:from-transparent after:via-border after:to-transparent",
        )}
      >
        {rows.map((row) => {
          const firstInRow = placed;
          placed += row.length;

          return (
            <li
              key={row[0]?.slug}
              // Each row sits in the gaps of the one below, like stacked balls.
              className="-mt-1.5 first:mt-0 lg:-mt-2"
            >
              <ul className="flex justify-center gap-1.5">
                {row.map((company, index) => (
                  <li
                    key={company.slug}
                    className="logo-ball group/ball relative hover:z-20 focus-within:z-20"
                    // Rows are listed top down but land bottom up.
                    style={poseFor(total - 1 - (firstInRow + index))}
                  >
                    <Link
                      href={`/company/${company.slug}`}
                      aria-label={`View details for ${company.name}`}
                      className={cn(
                        "flex size-11 items-center justify-center rounded-full border bg-card shadow-[0_10px_20px_-12px_oklch(0.2_0.03_40/0.5),0_1px_2px_oklch(0.2_0.03_40/0.08)] lg:size-14",
                        "transition-transform duration-300 ease-out motion-safe:hover:-translate-y-1.5 motion-safe:hover:scale-110",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                        company.isFeatured
                          ? "border-primary/60 ring-[3px] ring-primary/25"
                          : "border-border/80",
                      )}
                    >
                      <img
                        src={company.logoUrl}
                        alt=""
                        width={56}
                        height={56}
                        loading="lazy"
                        decoding="async"
                        className="size-full rounded-full object-contain p-2 lg:p-2.5"
                      />
                    </Link>
                    <span
                      className="pointer-events-none absolute -top-9 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-full bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background opacity-0 shadow-sm transition-opacity duration-0 group-focus-within/ball:opacity-100 group-focus-within/ball:duration-200 group-hover/ball:opacity-100 group-hover/ball:duration-200 lg:block"
                      aria-hidden="true"
                    >
                      {company.isFeatured
                        ? `${company.name} · Featured`
                        : company.name}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
