/** `id` of the element wrapping the company results (see `CompaniesList`). */
export const COMPANY_RESULTS_ID = "company-results";

/** `id` of the home page section holding the filter bar and the results. */
const DIRECTORY_ID = "directory";

/**
 * Brings the filters and the start of the company results into view after a
 * filter, sort or page change. Targets the home page's directory section (so
 * the filter bar stays visible) and falls back to the results list on pages
 * without it. Runs on the next frame so the list has re-rendered; each
 * target's `scroll-mt-*` offset keeps it clear of the navbar.
 */
export const scrollToResults = ({ instant = false } = {}) => {
  requestAnimationFrame(() => {
    const results =
      document.getElementById(DIRECTORY_ID) ??
      document.getElementById(COMPANY_RESULTS_ID);

    if (!results) {
      return;
    }

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    results.scrollIntoView({
      block: "start",
      behavior: instant || reduceMotion ? "auto" : "smooth",
    });
  });
};
