import { describe, expect, it } from "vitest";
import { parisDateTime } from "@/lib/time";
import { ExtraValidationError, quoteLine, type ExtraDefinition } from "./extras";
import type { StayTimeline } from "./stay";

const stay: StayTimeline = {
  arrivalAt: parisDateTime("2027-01-08", "16:00"),
  departureAt: parisDateTime("2027-01-10", "11:00"),
  checkedInAt: null,
  checkedOutAt: null,
};

const earlyCheckIn: ExtraDefinition = {
  id: "early",
  kind: "earlyCheckIn",
  active: true,
  pricing: { mode: "flat", priceCents: 3000 },
  deadline: { type: "dayBefore", anchor: "arrival", daysBefore: 1, time: "12:00" },
};

const breakfast: ExtraDefinition = {
  id: "breakfast",
  kind: "breakfast",
  active: true,
  pricing: {
    mode: "items",
    options: [
      { id: "croissant", name: { fr: "Croissant", en: "Croissant" }, priceCents: 150 },
      { id: "juice", name: { fr: "Jus d’orange", en: "Orange juice" }, priceCents: 400 },
    ],
  },
  deadline: { type: "dayBefore", anchor: "service", daysBefore: 1, time: "18:00" },
};

const transfer: ExtraDefinition = {
  id: "transfer",
  kind: "transfer",
  active: true,
  pricing: { mode: "route", options: [{ id: "airport", name: { fr: "Aéroport", en: "Airport" }, priceCents: 4500 }] },
  deadline: { type: "hoursBefore", anchor: "service", hours: 12 },
};

const expectError = (fn: () => unknown, code: ExtraValidationError["code"]) =>
  expect(fn).toThrowError(expect.objectContaining({ code }));

describe("quoteLine", () => {
  it("prices a flat extra on its fixed day", () => {
    const quote = quoteLine(earlyCheckIn, stay, { extraId: "early" }, parisDateTime("2027-01-06", "10:00"));
    expect(quote).toMatchObject({ serviceDay: "2027-01-08", totalCents: 3000 });
  });

  it("refuses a booking after the deadline", () => {
    expectError(
      () => quoteLine(earlyCheckIn, stay, { extraId: "early" }, parisDateTime("2027-01-07", "12:01")),
      "DEADLINE_PASSED",
    );
  });

  it("sums breakfast items chosen one by one", () => {
    const input = {
      extraId: "breakfast",
      serviceDay: "2027-01-09",
      items: [
        { optionId: "croissant", quantity: 2 },
        { optionId: "juice", quantity: 2 },
      ],
    };
    expect(quoteLine(breakfast, stay, input, parisDateTime("2027-01-08", "18:00")).totalCents).toBe(1100);
  });

  it("refuses an empty breakfast basket and an unknown item", () => {
    const now = parisDateTime("2027-01-07", "10:00");
    expectError(
      () => quoteLine(breakfast, stay, { extraId: "breakfast", serviceDay: "2027-01-09", items: [] }, now),
      "EMPTY_SELECTION",
    );
    expectError(
      () =>
        quoteLine(
          breakfast,
          stay,
          { extraId: "breakfast", serviceDay: "2027-01-09", items: [{ optionId: "caviar", quantity: 1 }] },
          now,
        ),
      "INVALID_OPTION",
    );
  });

  it("refuses a service day outside the stay", () => {
    expectError(
      () =>
        quoteLine(
          breakfast,
          stay,
          { extraId: "breakfast", serviceDay: "2027-01-12" },
          parisDateTime("2027-01-07", "10:00"),
        ),
      "INVALID_SERVICE_DAY",
    );
  });

  it("doubles the route price for a return trip", () => {
    const quote = quoteLine(
      transfer,
      stay,
      { extraId: "transfer", optionId: "airport", roundTrip: true, serviceDay: "2027-01-10" },
      parisDateTime("2027-01-09", "10:00"),
    );
    expect(quote.totalCents).toBe(9000);
  });

  it("refuses an inactive extra", () => {
    expectError(
      () =>
        quoteLine({ ...earlyCheckIn, active: false }, stay, { extraId: "early" }, parisDateTime("2027-01-05", "10:00")),
      "EXTRA_INACTIVE",
    );
  });
});
