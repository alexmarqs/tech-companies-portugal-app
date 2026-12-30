// Works out the main colour of a logo from its pixels. Pure: decoding the
// image is the caller's job (see `server/brand-colors.ts`).

/** Stored when a logo was looked at and has no usable colour. */
export const NO_BRAND_COLOR = "none";

const HUE_BINS = 24;
const MIN_ALPHA = 128;
const MIN_SATURATION = 0.3;
const MIN_LIGHTNESS = 0.15;
const MAX_LIGHTNESS = 0.9;
/** Below this share of the visible pixels, colour is a detail, not the brand. */
const MIN_COLOURED_SHARE = 0.03;

const toHsl = (r: number, g: number, b: number) => {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const lightness = (max + min) / 2;
  const delta = max - min;
  if (delta === 0) return { hue: 0, saturation: 0, lightness };

  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue: number;
  if (max === r / 255) hue = ((g - b) / 255 / delta) % 6;
  else if (max === g / 255) hue = (b - r) / 255 / delta + 2;
  else hue = (r - g) / 255 / delta + 4;

  return { hue: (hue * 60 + 360) % 360, saturation, lightness };
};

const toHex = (value: number) =>
  Math.round(value).toString(16).padStart(2, "0");

/**
 * The logo's dominant colour as `#rrggbb`, from RGBA pixels (4 bytes each).
 * Transparent, near-white, near-black and grey pixels are ignored, the rest
 * are grouped by hue, and the heaviest group (more saturated pixels weigh
 * more) is averaged. Null for a logo that is black, white or grey.
 */
export const pickBrandColor = (rgba: Uint8Array): string | null => {
  const bins = Array.from({ length: HUE_BINS }, () => ({
    weight: 0,
    r: 0,
    g: 0,
    b: 0,
  }));
  let visible = 0;
  let coloured = 0;

  for (let i = 0; i + 3 < rgba.length; i += 4) {
    const r = rgba[i] ?? 0;
    const g = rgba[i + 1] ?? 0;
    const b = rgba[i + 2] ?? 0;
    if ((rgba[i + 3] ?? 0) < MIN_ALPHA) continue;
    visible++;

    const { hue, saturation, lightness } = toHsl(r, g, b);
    if (
      saturation < MIN_SATURATION ||
      lightness < MIN_LIGHTNESS ||
      lightness > MAX_LIGHTNESS
    ) {
      continue;
    }
    coloured++;

    const bin = bins[Math.floor((hue / 360) * HUE_BINS) % HUE_BINS];
    if (!bin) continue;
    bin.weight += saturation;
    bin.r += r * saturation;
    bin.g += g * saturation;
    bin.b += b * saturation;
  }

  if (visible === 0 || coloured / visible < MIN_COLOURED_SHARE) return null;

  const top = bins.reduce((best, bin) =>
    bin.weight > best.weight ? bin : best,
  );
  if (top.weight === 0) return null;

  return `#${toHex(top.r / top.weight)}${toHex(top.g / top.weight)}${toHex(top.b / top.weight)}`;
};

/** A stored `brand_color` as a usable colour: 'none' and null are neither. */
export const toBrandColor = (stored: string | null | undefined) =>
  stored && /^#[0-9a-f]{6}$/.test(stored) ? stored : undefined;
