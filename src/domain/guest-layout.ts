/**
 * How the guidebook is laid out, chosen per property in the back-office:
 * - `menu`: the layout of the brief. Phone: top bar with the cart, tabs at the bottom.
 *   Computer: a menu on the left with every tab and the cart.
 * - `story`: the guidebook reads like a book. Phone: no top bar, tabs at the bottom.
 *   Computer: no menu, the home screen is the table of contents and each chapter ends
 *   on the next one; the cart shows in the header only once it holds something.
 */
export const GUEST_LAYOUTS = ["menu", "story"] as const;
export type GuestLayout = (typeof GUEST_LAYOUTS)[number];
export const DEFAULT_GUEST_LAYOUT: GuestLayout = "menu";
