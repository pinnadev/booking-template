import { describe, expect, it } from "vitest";
import { parisDateTime } from "@/lib/time";
import { getStayPhase, isAccessWindowOpen, type StayTimeline } from "./stay";

// Reservation R-101 from the brief: 8 Jan 2027 16:00 to 10 Jan 2027 11:00, Paris time.
const stay: StayTimeline = {
  arrivalAt: parisDateTime("2027-01-08", "16:00"),
  departureAt: parisDateTime("2027-01-10", "11:00"),
  checkedInAt: null,
  checkedOutAt: null,
};
const at = (day: string, time: string) => parisDateTime(day, time);

describe("getStayPhase", () => {
  it.each([
    ["2027-01-05", "12:00", "upcoming"],
    ["2027-01-07", "00:00", "dayBeforeArrival"],
    ["2027-01-08", "09:00", "arrivalDay"],
    ["2027-01-09", "10:00", "dayBeforeDeparture"],
    ["2027-01-10", "08:00", "departureDay"],
    ["2027-01-11", "08:00", "ended"],
  ] as const)("on %s at %s the phase is %s", (day, time, phase) => {
    expect(getStayPhase(stay, at(day, time))).toBe(phase);
  });

  it("switches to checkedIn once the guest confirmed the check-in", () => {
    const checkedIn = { ...stay, checkedInAt: at("2027-01-08", "16:20") };
    expect(getStayPhase(checkedIn, at("2027-01-08", "18:00"))).toBe("checkedIn");
  });

  it("returns duringStay on the days between arrival and the eve of departure", () => {
    const longStay = { ...stay, departureAt: parisDateTime("2027-01-14", "11:00") };
    expect(getStayPhase(longStay, at("2027-01-10", "12:00"))).toBe("duringStay");
  });

  it("ends as soon as the guest confirmed the departure", () => {
    const checkedOut = { ...stay, checkedOutAt: at("2027-01-10", "09:30") };
    expect(getStayPhase(checkedOut, at("2027-01-10", "09:45"))).toBe("ended");
  });

  it("uses Paris days, not UTC days", () => {
    // 23:30 in Paris on 6 Jan is still 6 Jan, although it is 22:30 UTC.
    expect(getStayPhase(stay, at("2027-01-06", "23:30"))).toBe("upcoming");
    expect(getStayPhase(stay, at("2027-01-07", "00:30"))).toBe("dayBeforeArrival");
  });
});

describe("isAccessWindowOpen (business rule 1)", () => {
  it.each([
    ["2027-01-06", "23:59", false],
    ["2027-01-07", "00:00", true],
    ["2027-01-10", "23:59", true],
    ["2027-01-11", "00:00", false],
  ] as const)("on %s at %s it is %s", (day, time, open) => {
    expect(isAccessWindowOpen(stay, at(day, time))).toBe(open);
  });

  it("closes after check-out, even on departure day", () => {
    const checkedOut = { ...stay, checkedOutAt: at("2027-01-10", "09:30") };
    expect(isAccessWindowOpen(checkedOut, at("2027-01-10", "10:00"))).toBe(false);
  });
});
