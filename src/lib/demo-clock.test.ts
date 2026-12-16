import { describe, expect, it } from "vitest";
import { parseDemoNow } from "./demo-clock";

const fromUrl = (query: string) => parseDemoNow(new URL(`https://x/fr/g/t?at=${query}`).searchParams.get("at"));

describe("parseDemoNow", () => {
  it("reads a Paris wall-clock time, whatever the server's time zone", () => {
    expect(fromUrl("2027-01-08T15:00")?.toISOString()).toBe("2027-01-08T14:00:00.000Z");
    expect(fromUrl("2027-07-08T15:00")?.toISOString()).toBe("2027-07-08T13:00:00.000Z");
  });

  it("reads a bare day as noon in Paris", () => {
    expect(fromUrl("2027-01-08")?.toISOString()).toBe("2027-01-08T11:00:00.000Z");
  });

  it("survives the + of an offset typed in the address bar", () => {
    expect(fromUrl("2027-01-08T15:00+01:00")?.toISOString()).toBe("2027-01-08T14:00:00.000Z");
    expect(fromUrl("2027-01-08T15:00%2B01:00")?.toISOString()).toBe("2027-01-08T14:00:00.000Z");
    expect(fromUrl("2027-01-08T14:00Z")?.toISOString()).toBe("2027-01-08T14:00:00.000Z");
  });

  it("rejects anything else", () => {
    expect(fromUrl("demain")).toBeNull();
    expect(parseDemoNow("")).toBeNull();
    expect(parseDemoNow(null)).toBeNull();
  });
});
