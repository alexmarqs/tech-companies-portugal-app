import {
  categoryLocationPath,
  getCategoryLocations,
} from "@/lib/category-locations";
import { APP_URL } from "@/lib/metadata";
import { getParsedCompaniesData } from "@tech-companies-portugal/core/server";
import type { MetadataRoute } from "next";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { availableLocations, companies, updatedAtISODate } =
    await getParsedCompaniesData();

  const locations = availableLocations.map((location) => ({
    url: `${APP_URL}/location/${encodeURIComponent(location)}`,
    lastModified: updatedAtISODate,
  }));

  // A sector in a city, e.g. /location/Porto/FinTech (only pairs with enough
  // companies to have a page).
  const categoryLocations = getCategoryLocations(companies).map(
    ({ category, location }) => ({
      url: `${APP_URL}${categoryLocationPath(category, location)}`,
      lastModified: updatedAtISODate,
    }),
  );

  return [...locations, ...categoryLocations];
}
