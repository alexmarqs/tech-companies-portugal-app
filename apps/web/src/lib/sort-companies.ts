import type { Company } from "@tech-companies-portugal/core";
import type { CompanySort } from "./search-params";

const toTime = (createdAt?: string) => {
  if (!createdAt) return Number.NEGATIVE_INFINITY;
  const time = Date.parse(createdAt);
  return Number.isNaN(time) ? Number.NEGATIVE_INFINITY : time;
};

export function sortCompanies(
  companies: Company[],
  sort: CompanySort,
): Company[] {
  if (sort !== "newest") return [...companies];
  // Featured companies stay on top, as in the default order; the rest are
  // newest first. Array.prototype.sort is stable, so ties keep input order.
  return [...companies].sort((a, b) => {
    const featured = Number(!!b.isFeatured) - Number(!!a.isFeatured);
    if (featured !== 0) return featured;
    const ta = toTime(a.createdAt);
    const tb = toTime(b.createdAt);
    if (ta === tb) return 0;
    return ta < tb ? 1 : -1;
  });
}
