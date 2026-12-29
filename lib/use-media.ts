"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Follows a CSS media query. For behaviour only; use Tailwind breakpoints for layout. */
export function useMedia(query: string) {
  const subscribe = useCallback((cb: () => void) => {
    const m = window.matchMedia?.(query);
    m?.addEventListener("change", cb);
    return () => m?.removeEventListener("change", cb);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(query).matches ?? false, () => false);
}
