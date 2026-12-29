import { cn } from "@/lib/utils";

/** Width / height of a cover, and of the middle part phones show of it. */
export const COVER_ASPECT = 4;
export const COVER_PHONE_ASPECT = 3;

// Soft washes in the site's own colours, for a company whose logo has no
// colour to borrow (or no logo). Which one it gets is fixed by its slug, so
// neighbours differ and a company always looks the same.
const DEFAULT_WASHES = [
  "from-primary/30 via-accent to-amber-200/40",
  "from-amber-200/50 via-accent to-primary/25",
  "from-primary/20 via-amber-100/60 to-emerald-200/40",
  "from-emerald-200/40 via-accent to-primary/25",
  "from-rose-200/50 via-accent to-amber-200/40",
];

// The logo's colour, thinned into the card so it tints instead of shouting,
// running into a neighbouring hue so the band is a gradient and not a flat
// block the logo would disappear into.
const brandWash = (brandColor: string) =>
  ({
    "--brand": brandColor,
    backgroundImage: [
      "linear-gradient(100deg,",
      "color-mix(in oklab, var(--brand) 38%, var(--color-card)),",
      "color-mix(in oklab, var(--brand) 12%, var(--color-card)) 52%,",
      "color-mix(in oklab, oklch(from var(--brand) l c calc(h + 55)) 30%, var(--color-card)))",
    ].join(" "),
  }) as React.CSSProperties;

const washFor = (slug: string) => {
  let hash = 0;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return DEFAULT_WASHES[hash % DEFAULT_WASHES.length];
};

/**
 * The band across the top of a company's card. In order: the cover its
 * members set; else a gradient built from its logo's main colour (worked out
 * when a logo is found, `companies.brand_color`); else a generated wash.
 * Never a stock photo, which would show an office that isn't theirs. Every
 * variant fades into the card, so the name and actions under it stay
 * readable.
 */
export const CompanyCover = ({
  slug,
  coverUrl,
  brandColor,
  className,
}: {
  slug: string;
  coverUrl?: string | null;
  brandColor?: string | null;
  className?: string;
}) => (
  <div
    aria-hidden="true"
    className={cn(
      "relative overflow-hidden",
      // The shapes of COVER_PHONE_ASPECT and COVER_ASPECT, so the part members
      // position in the editor is the part visitors see.
      coverUrl ? "aspect-3/1 sm:aspect-4/1" : "h-28 sm:h-32",
      className,
    )}
  >
    {coverUrl ? (
      <>
        {/* 1px short: the height is rarely a whole number of pixels, and the
            image would show through the fade as a line in the last row. */}
        <img
          src={coverUrl}
          alt=""
          className="h-[calc(100%-1px)] w-full object-cover"
        />
        {/* Calms any photo before the fade. */}
        <div className="absolute inset-0 bg-background/20" />
      </>
    ) : (
      <>
        {brandColor ? (
          <div className="absolute inset-0" style={brandWash(brandColor)} />
        ) : (
          <div
            className={cn("absolute inset-0 bg-linear-to-r", washFor(slug))}
          />
        )}
        <div className="absolute inset-0 bg-[radial-gradient(circle,var(--color-primary)_1px,transparent_1.5px)] bg-size-[18px_18px] opacity-15" />
      </>
    )}
    <div className="absolute inset-0 bg-linear-to-b from-transparent via-card/10 to-card" />
  </div>
);
