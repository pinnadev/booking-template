import type { IconName } from "@/components/ui/icon";

/**
 * The chapters of the guidebook, in reading order. The home screen is their table of
 * contents; each chapter page ends with a link to the next one, as in a printed book.
 */
export const GUIDEBOOK_CHAPTERS = [
  { segment: "arrival", icon: "key" },
  { segment: "accommodation", icon: "bed" },
  { segment: "rules", icon: "list" },
  { segment: "neighborhood", icon: "pin" },
  { segment: "extras", icon: "bag" },
  { segment: "contacts", icon: "phone" },
] as const satisfies readonly { segment: string; icon: IconName }[];

export type ChapterSegment = (typeof GUIDEBOOK_CHAPTERS)[number]["segment"];

/** A chapter with its label, ready to hand to a client component. */
export interface ChapterLink {
  segment: ChapterSegment;
  icon: IconName;
  label: string;
}
