import { scrollToResults } from "@/lib/scroll-to-results";
import { useEffect, useRef } from "react";

/**
 * Lands visitors who open a filtered link (a shared `?category=…`, the push
 * notification's `/?sort=newest`, page 2 of a search) on the results instead
 * of the hero above them. Runs once, on mount, and only from the top of the
 * page, so a reload or back navigation keeps the browser's restored position.
 */
export const useScrollToResultsOnLanding = (hasActiveParams: boolean) => {
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) {
      return;
    }

    hasRun.current = true;

    if (hasActiveParams && window.scrollY === 0) {
      scrollToResults({ instant: true });
    }
  }, [hasActiveParams]);
};
