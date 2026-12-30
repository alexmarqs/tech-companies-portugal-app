/** `unstable_cache` tag for the companies catalogue; expired whenever a listing changes. */
export const COMPANIES_DATA_TAG = "companies-data";

export const APP_URL = process.env.VERCEL_URL
  ? "https://techcompaniesportugal.fyi"
  : "http://localhost:3000";

/** A company shows the "New" badge for this many days after it is added. */
export const NEW_COMPANY_DAYS = 6;

/** Requests per minute for new API keys; per-key overrides are set in the DB. */
export const API_KEY_RATE_LIMIT_PER_MINUTE = 60;

/**
 * Active (unrevoked, unexpired) keys a user may hold. Limits are per key, so
 * this also caps a user's total request rate.
 */
export const MAX_ACTIVE_API_KEYS = 2;

/**
 * Most categories and office cities a listing can have. Kept small so a card
 * stays one line of chips; nearly every company has one category and at most
 * five offices.
 */
export const MAX_COMPANY_CATEGORIES = 3;
export const MAX_COMPANY_LOCATIONS = 5;

/** Tabs on the `/settings` page, also linked from emails (`?tab=`). */
export enum SettingsTab {
  ACCOUNT = "account",
  API_KEYS = "api-keys",
  NOTIFICATIONS = "notifications",
  COMPANIES = "companies",
}

/** Paid Featured companies that can appear across the directory at once. */
export const MAX_PAID_FEATURED_COMPANIES = 5;
