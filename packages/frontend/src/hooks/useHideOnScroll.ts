import { useEffect, useState } from "react";

/**
 * True while the reader scrolls down past the top bar, false again as soon
 * as they scroll up (or reach the top). The CSS only uses it on phones, where
 * the two-row top bar would otherwise cover a fifth of the screen.
 */
export function useHideOnScroll(threshold = 80) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    function onScroll() {
      const y = window.scrollY;
      if (y < threshold || y < last - 6) setHidden(false);
      else if (y > last + 6) setHidden(true);
      last = y;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);
  return hidden;
}
