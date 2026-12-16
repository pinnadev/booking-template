/**
 * Text of a "join this wifi" QR code, the format phone cameras understand
 * (`WIFI:T:WPA;S:network;P:password;;`). `\ ; , : "` are escaped with a backslash.
 */
export function wifiQrPayload(network: string, password: string): string {
  const escape = (value: string) => value.replace(/([\\;,:"])/g, "\\$1");
  const security = password ? `T:WPA;P:${escape(password)};` : "T:nopass;";
  return `WIFI:${security}S:${escape(network)};;`;
}
