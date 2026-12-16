import { z } from "zod";
import { parisDateTime, parisDay } from "@/lib/time";
import { DomainError } from "./errors";
import { imageUrlSchema } from "./images";
import { localizedSchema } from "./localized";
import type { StayTimeline } from "./stay";

export const EXTRA_KINDS = [
  "earlyCheckIn",
  "lateCheckOut",
  "breakfast",
  "transfer",
  "bikeRental",
  "dinner",
  "bundle",
] as const;
export type ExtraKind = (typeof EXTRA_KINDS)[number];

const optionSchema = z.object({
  id: z.string(),
  name: localizedSchema,
  priceCents: z.number().int().nonnegative(),
});
export type ExtraOption = z.infer<typeof optionSchema>;

/**
 * How an extra is priced. Each variant matches one way of configuring the extra
 * in the guest form, so adding a new kind of extra usually means picking one of
 * these, not writing new pricing code.
 */
export const pricingSchema = z.discriminatedUnion("mode", [
  /** One fixed price: early check-in, late check-out, bundle. */
  z.object({ mode: z.literal("flat"), priceCents: z.number().int().nonnegative() }),
  /** Price per unit and per day: bikes. */
  z.object({ mode: z.literal("perUnitPerDay"), priceCents: z.number().int().nonnegative() }),
  /** The guest picks items one by one: breakfast basket. */
  z.object({ mode: z.literal("items"), options: z.array(optionSchema).min(1) }),
  /** One option times a number of people: dinner menus. */
  z.object({ mode: z.literal("optionPerPerson"), options: z.array(optionSchema).min(1) }),
  /** One route, price set by distance, optional return trip: transfer. */
  z.object({ mode: z.literal("route"), options: z.array(optionSchema).min(1) }),
]);
export type Pricing = z.infer<typeof pricingSchema>;

/** Last moment to book, relative to the arrival, the departure or the day the service happens. */
export const deadlineSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("dayBefore"),
    anchor: z.enum(["arrival", "departure", "service"]),
    daysBefore: z.number().int().nonnegative(),
    time: z.string().regex(/^\d{2}:\d{2}$/),
  }),
  z.object({
    type: z.literal("hoursBefore"),
    anchor: z.enum(["arrival", "departure", "service"]),
    hours: z.number().int().positive(),
  }),
]);
export type Deadline = z.infer<typeof deadlineSchema>;

export interface ExtraDefinition {
  id: string;
  kind: ExtraKind;
  pricing: Pricing;
  deadline: Deadline;
  active: boolean;
}

/** What the guest chose in the extra form. Every field is checked against the extra's pricing. */
export const orderLineInputSchema = z.object({
  extraId: z.string(),
  /** `yyyy-MM-dd`, Paris. Ignored for early check-in and late check-out, which have a fixed day. */
  serviceDay: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  /** `HH:mm`, Paris. Pick-up time for a transfer. */
  serviceTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  quantity: z.number().int().positive().max(20).optional(),
  days: z.number().int().positive().max(30).optional(),
  optionId: z.string().optional(),
  roundTrip: z.boolean().optional(),
  items: z.array(z.object({ optionId: z.string(), quantity: z.number().int().positive().max(20) })).optional(),
});
export type OrderLineInput = z.infer<typeof orderLineInputSchema>;

export type ExtraValidationCode =
  "EXTRA_INACTIVE" | "INVALID_SERVICE_DAY" | "DEADLINE_PASSED" | "INVALID_OPTION" | "EMPTY_SELECTION";

export class ExtraValidationError extends DomainError<ExtraValidationCode> {
  constructor(code: ExtraValidationCode) {
    super(code);
  }
}

/** The Paris day the service happens on. */
export function resolveServiceDay(extra: ExtraDefinition, stay: StayTimeline, input: OrderLineInput): string {
  if (extra.kind === "earlyCheckIn") return parisDay(stay.arrivalAt);
  if (extra.kind === "lateCheckOut") return parisDay(stay.departureAt);
  const day = input.serviceDay ?? parisDay(stay.arrivalAt);
  if (day < parisDay(stay.arrivalAt) || day > parisDay(stay.departureAt)) {
    throw new ExtraValidationError("INVALID_SERVICE_DAY");
  }
  return day;
}

export function bookingDeadline(extra: ExtraDefinition, stay: StayTimeline, serviceDay: string): Date {
  const { deadline } = extra;
  const anchor =
    deadline.anchor === "arrival"
      ? stay.arrivalAt
      : deadline.anchor === "departure"
        ? stay.departureAt
        : parisDateTime(serviceDay, "00:00");
  if (deadline.type === "hoursBefore") {
    return new Date(anchor.getTime() - deadline.hours * 3_600_000);
  }
  const anchorDay = deadline.anchor === "service" ? serviceDay : parisDay(anchor);
  const [y, m, d] = anchorDay.split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d - deadline.daysBefore)).toISOString().slice(0, 10);
  return parisDateTime(day, deadline.time);
}

function findOption(pricing: { options: ExtraOption[] }, optionId: string | undefined): ExtraOption {
  const option = pricing.options.find((candidate) => candidate.id === optionId);
  if (!option) throw new ExtraValidationError("INVALID_OPTION");
  return option;
}

/** The lowest price a guest can pay for an extra, and whether it is a "from" price. */
export function startingPrice(pricing: Pricing): { cents: number; from: boolean } {
  if (pricing.mode === "flat" || pricing.mode === "perUnitPerDay")
    return { cents: pricing.priceCents, from: pricing.mode !== "flat" };
  return { cents: Math.min(...pricing.options.map((option) => option.priceCents)), from: true };
}

/** Server-side price of one order line, in cents. Never trust a price sent by the browser. */
export function priceLine(extra: ExtraDefinition, input: OrderLineInput): number {
  const { pricing } = extra;
  switch (pricing.mode) {
    case "flat":
      return pricing.priceCents;
    case "perUnitPerDay":
      return pricing.priceCents * (input.quantity ?? 1) * (input.days ?? 1);
    case "items": {
      const total = (input.items ?? []).reduce(
        (sum, item) => sum + findOption(pricing, item.optionId).priceCents * item.quantity,
        0,
      );
      if (total === 0) throw new ExtraValidationError("EMPTY_SELECTION");
      return total;
    }
    case "optionPerPerson":
      return findOption(pricing, input.optionId).priceCents * (input.quantity ?? 1);
    case "route":
      return findOption(pricing, input.optionId).priceCents * (input.roundTrip ? 2 : 1);
  }
}

/** Validates a line against the stay and the clock, and returns its service day and price. */
export function quoteLine(
  extra: ExtraDefinition,
  stay: StayTimeline,
  input: OrderLineInput,
  now: Date,
): { serviceDay: string; totalCents: number; deadline: Date } {
  if (!extra.active) throw new ExtraValidationError("EXTRA_INACTIVE");
  const serviceDay = resolveServiceDay(extra, stay, input);
  const deadline = bookingDeadline(extra, stay, serviceDay);
  if (now > deadline) throw new ExtraValidationError("DEADLINE_PASSED");
  return { serviceDay, totalCents: priceLine(extra, input), deadline };
}

export const PRICING_MODES = [
  "flat",
  "perUnitPerDay",
  "items",
  "optionPerPerson",
  "route",
] as const satisfies readonly Pricing["mode"][];

/** The pricing mode the guest form expects for each kind of extra. */
export const DEFAULT_PRICING_MODE: Record<ExtraKind, Pricing["mode"]> = {
  earlyCheckIn: "flat",
  lateCheckOut: "flat",
  bundle: "flat",
  breakfast: "items",
  transfer: "route",
  bikeRental: "perUnitPerDay",
  dinner: "optionPerPerson",
};

/** An extra as the back-office edits it. Prices and deadlines are checked by the same schemas as the guest side. */
export const extraInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  kind: z.enum(EXTRA_KINDS),
  name: localizedSchema.refine((text) => text.fr.trim() !== "", { path: ["fr"] }),
  description: localizedSchema,
  imageUrl: imageUrlSchema.nullish(),
  pricing: pricingSchema,
  deadline: deadlineSchema,
  includes: z.array(z.enum(EXTRA_KINDS)).nullish(),
  providerId: z.string().min(1).nullish(),
  position: z.number().int().min(0).max(999),
  active: z.boolean(),
});
export type ExtraInput = z.input<typeof extraInputSchema>;
