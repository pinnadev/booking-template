"use client";

import { useSyncExternalStore } from "react";

const subscribeNoop = () => () => {};

/**
 * False during the server render and the first client render, true after.
 * For UI that depends on browser-only state (localStorage…), to avoid a hydration mismatch.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
}
