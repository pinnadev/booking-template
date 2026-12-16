import { describe, expect, it } from "vitest";
import { wifiQrPayload } from "./wifi";

describe("wifiQrPayload", () => {
  it("builds the format phone cameras read", () => {
    expect(wifiQrPayload("GuestAdam-Chartrons", "chartrons2026")).toBe(
      "WIFI:T:WPA;P:chartrons2026;S:GuestAdam-Chartrons;;",
    );
  });

  it("escapes the characters that would break the code", () => {
    expect(wifiQrPayload("Box;1", 'a:b,c\\d"e')).toBe('WIFI:T:WPA;P:a\\:b\\,c\\\\d\\"e;S:Box\\;1;;');
  });

  it("handles an open network", () => {
    expect(wifiQrPayload("Café", "")).toBe("WIFI:T:nopass;S:Café;;");
  });
});
