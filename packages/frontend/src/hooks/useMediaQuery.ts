import { useCallback, useSyncExternalStore } from "react";

/** Phones and small tablets: the same width as the CSS phone layouts. */
export const PHONE_QUERY = "(max-width: 760px)";

/** Whether a CSS media query matches now; updates when it changes. */
export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window.matchMedia !== "function") return () => {};
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () =>
      typeof window.matchMedia === "function" &&
      window.matchMedia(query).matches,
    () => false
  );
}
