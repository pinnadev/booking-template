/**
 * Transition types for guest links (see the page transitions in globals.css).
 * Forward: deeper in the guidebook (a chapter, an extra). Back: towards the home screen.
 */
export const NAV_FORWARD = ["nav-forward"];
export const NAV_BACK = ["nav-back"];

/** What a page does when it enters or leaves, by transition type. */
export const PAGE_TRANSITION = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  default: "page",
};

/** Name shared by an extra's photo on its card and on its page, so it moves from one to the other. */
export function extraPhotoName(extraId: string) {
  return `extra-photo-${extraId}`;
}
