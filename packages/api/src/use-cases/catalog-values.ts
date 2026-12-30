import { normalizeText, toFilterSlug } from "@tech-companies-portugal/core";
import { type ErrorDetail, ValidationError } from "./errors";

/**
 * Maps each given category or location (a stored name like "FinTech 💳", the
 * display name "FinTech" or the slug "fintech") to the stored name, so the
 * directory never gets a near-duplicate value. Rejects unknown values with one
 * detail each. Keeps the input order and drops repeats.
 */
export const resolveCatalogValues = (
  kind: "categories" | "locations",
  given: string[],
  allowed: string[],
): string[] => {
  const bySlug = new Map<string, string>();
  for (const name of allowed) {
    const slug = toFilterSlug(name);
    if (slug && !bySlug.has(slug)) bySlug.set(slug, name);
  }

  const resolved: string[] = [];
  const details: ErrorDetail[] = [];

  given.forEach((value, index) => {
    const match = bySlug.get(toFilterSlug(normalizeText(value)));
    if (!match) {
      details.push({
        code: "unknown_value",
        message: `"${value}" is not a known ${kind === "categories" ? "category" : "location"}.`,
        path: `${kind}.${index}`,
      });
    } else if (!resolved.includes(match)) {
      resolved.push(match);
    }
  });

  if (details.length > 0) {
    throw new ValidationError(`Unknown ${kind}.`, details);
  }

  return resolved;
};
