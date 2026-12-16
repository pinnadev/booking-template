"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { OrderLineInput } from "@/domain/extras";
import type { Localized } from "@/domain/localized";

export interface CartLine {
  /** Local id, so the same extra can be in the cart twice with different choices. */
  key: string;
  input: OrderLineInput;
  /** Shown in the cart only. The server recomputes the price at checkout. */
  name: Localized;
  estimatedCents: number;
  summary: string;
}

interface CartState {
  /** The reservation this cart belongs to: one device can open several guest links. */
  token: string | null;
  lines: CartLine[];
  bindTo: (token: string) => void;
  add: (line: Omit<CartLine, "key">) => void;
  remove: (key: string) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      token: null,
      lines: [],
      bindTo: (token) => {
        if (get().token !== token) set({ token, lines: [] });
      },
      add: (line) => set((state) => ({ lines: [...state.lines, { ...line, key: crypto.randomUUID() }] })),
      remove: (key) => set((state) => ({ lines: state.lines.filter((line) => line.key !== key) })),
      clear: () => set({ lines: [] }),
    }),
    { name: "guest-adam-cart", storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);

export const selectCartCount = (state: CartState) => state.lines.length;
export const selectCartTotal = (state: CartState) => state.lines.reduce((sum, line) => sum + line.estimatedCents, 0);
