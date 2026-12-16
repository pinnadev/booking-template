"use client";

import { useEffect } from "react";
import { useCartStore } from "@/stores/cart-store";

/** Empties the cart when the guest comes back from a successful Stripe payment. */
export function ClearCartOnPaid() {
  const clear = useCartStore((state) => state.clear);
  useEffect(() => clear(), [clear]);
  return null;
}
