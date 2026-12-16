import type { Formats } from "next-intl";

/** Named date and number formats, shared by every locale. Use them as `format.dateTime(date, "day")`. */
export const formats = {
  dateTime: {
    day: { weekday: "long", day: "numeric", month: "long" },
    shortDay: { weekday: "short", day: "numeric", month: "short" },
    time: { hour: "2-digit", minute: "2-digit" },
    dayTime: { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" },
  },
  number: {
    price: { style: "currency", currency: "EUR" },
  },
} satisfies Formats;
