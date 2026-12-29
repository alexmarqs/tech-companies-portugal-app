export type Company = {
  slug: string;
  name: string;
  description: string;
  websiteUrl: string;
  careersUrl: string;
  githubUrl: string;
  instagramUrl?: string;
  facebookUrl?: string;
  categories: string[] | string;
  locations: string[];
  isFeatured?: boolean;
  /**
   * When a paid placement stops, for a company featured only because of it
   * (absent for hand-picked ones). Lets a cached catalogue drop the
   * placement on time: see `expireEndedPlacements`.
   */
  featuredUntil?: string;
  logoUrl?: string;
  /** The header image on the company's page, when its members set one. */
  coverUrl?: string;
  /** The main colour of the logo, `#rrggbb`, when it has one. */
  brandColor?: string;
  /** ISO timestamp of when the company was first added (DB-backed only). */
  createdAt?: string;
  /** Added within the last `NEW_COMPANY_DAYS` days. */
  isNew?: boolean;
  /** Has an owner (`company_members`): shown as "Verified". */
  isClaimed?: boolean;
};

/**
 * Where a company came from. `readme`: imported from the community GitHub
 * list, before submissions replaced it. `manual`: added by the maintainer.
 * `app`: an approved submission.
 */
export type CompanySource = "readme" | "manual" | "app";
