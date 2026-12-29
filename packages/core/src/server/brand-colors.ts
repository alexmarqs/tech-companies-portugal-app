import "server-only";

import {
  getCompaniesForBrandColor,
  setCompanyBrandColor,
} from "@tech-companies-portugal/db/queries";
import type { DbClient } from "@tech-companies-portugal/db/types";
import { NO_BRAND_COLOR, pickBrandColor } from "../brand-color";

const CONCURRENCY = 8;
const FETCH_TIMEOUT_MS = 10_000;
/** Enough pixels to judge a logo's colour, few enough to be instant. */
const SAMPLE_SIZE = 48;

/** The dominant colour of an image file; null when it has none. */
export const extractBrandColor = async (
  image: Uint8Array,
): Promise<string | null> => {
  // Loaded on use: sharp is a native module, and only this function needs it.
  const { default: sharp } = await import("sharp");
  const { data } = await sharp(image)
    .resize(SAMPLE_SIZE, SAMPLE_SIZE, { fit: "inside" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return pickBrandColor(data);
};

/** Sharp on any screen at the sizes the site shows a logo. */
const LOGO_SIZE = 512;
/** Refuses small files that unpack into huge images. */
const MAX_LOGO_PIXELS = 25_000_000;

/**
 * An uploaded logo made ready to store: shrunk, turned the right way up and
 * written again as a PNG, which drops anything hidden in the file. Comes with
 * its colour as `companies.brand_color` stores it. Null when it isn't a
 * readable image.
 */
export const prepareLogo = async (
  image: Uint8Array,
): Promise<{ png: Uint8Array; brandColor: string } | null> => {
  const { default: sharp } = await import("sharp");

  let png: Uint8Array;
  try {
    png = await sharp(image, { limitInputPixels: MAX_LOGO_PIXELS })
      .rotate()
      .resize(LOGO_SIZE, LOGO_SIZE, { fit: "inside", withoutEnlargement: true })
      .png()
      .toBuffer();
  } catch {
    return null;
  }

  return { png, brandColor: (await extractBrandColor(png)) ?? NO_BRAND_COLOR };
};

export type BrandColorsResult = {
  /** Slug and the colour found. */
  colored: { slug: string; color: string }[];
  /** Logos with no usable colour (black, white or grey). */
  colorless: string[];
  /** Logos that could not be fetched or read; tried again next time. */
  failed: string[];
};

/**
 * Works out the brand colour of listed companies that have a logo and no
 * colour yet, and stores it. To work one out again, set its `brand_color`
 * to null. One bad logo never stops the rest.
 */
export const backfillBrandColors = async (
  supabase: DbClient,
  { limit }: { limit: number },
): Promise<BrandColorsResult> => {
  const companies = await getCompaniesForBrandColor(supabase, { limit });
  const result: BrandColorsResult = { colored: [], colorless: [], failed: [] };

  for (let i = 0; i < companies.length; i += CONCURRENCY) {
    await Promise.all(
      companies.slice(i, i + CONCURRENCY).map(async (company) => {
        try {
          const response = await fetch(company.logo_url, {
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);

          const color = await extractBrandColor(
            new Uint8Array(await response.arrayBuffer()),
          );
          await setCompanyBrandColor(supabase, {
            id: company.id,
            logoUrl: company.logo_url,
            brandColor: color ?? NO_BRAND_COLOR,
          });

          if (color) result.colored.push({ slug: company.slug, color });
          else result.colorless.push(company.slug);
        } catch {
          result.failed.push(company.slug);
        }
      }),
    );
  }

  return result;
};
