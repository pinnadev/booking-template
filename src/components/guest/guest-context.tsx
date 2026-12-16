"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useCartStore } from "@/stores/cart-store";

interface GuestContextValue {
  token: string;
  /** Base path of this guidebook, e.g. `/g/abc123` (the locale prefix is added by the i18n Link). */
  basePath: `/g/${string}`;
}

const GuestContext = createContext<GuestContextValue | null>(null);

export function GuestProvider({ token, children }: { token: string; children: ReactNode }) {
  const bindTo = useCartStore((state) => state.bindTo);
  useEffect(() => bindTo(token), [bindTo, token]);
  return <GuestContext.Provider value={{ token, basePath: `/g/${token}` }}>{children}</GuestContext.Provider>;
}

export function useGuest(): GuestContextValue {
  const value = useContext(GuestContext);
  if (!value) throw new Error("useGuest must be used inside <GuestProvider>");
  return value;
}
