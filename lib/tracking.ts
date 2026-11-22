import { randomBytes } from "node:crypto";

export const CARRIERS = ["USPS", "UPS", "FedEx", "DHL", "Other"] as const;
export type Carrier = (typeof CARRIERS)[number];

/** Letters, digits, dashes and spaces only; blocks anything URL- or markup-like. */
export const TRACKING_NUMBER_RE = /^[A-Za-z0-9][A-Za-z0-9 -]{4,39}$/;

export function normalizeTrackingNumber(value: string) {
  return value.replace(/\s+/g, "").toUpperCase();
}

/** Public carrier tracking page for known carriers, otherwise null. */
export function buildTrackingUrl(
  carrier: string,
  number: string,
): string | null {
  const n = encodeURIComponent(normalizeTrackingNumber(number));
  switch (carrier) {
    case "USPS":
      return `https://tools.usps.com/go/TrackConfirmAction?tLabels=${n}`;
    case "UPS":
      return `https://www.ups.com/track?tracknum=${n}`;
    case "FedEx":
      return `https://www.fedex.com/fedextrack/?trknbr=${n}`;
    case "DHL":
      return `https://www.dhl.com/us-en/home/tracking/tracking-express.html?submit=1&tracking-id=${n}`;
    default:
      return null;
  }
}

export function orderRef(id: string) {
  return id.slice(-8).toUpperCase();
}

/** 256-bit unguessable token for the private, login-free tracking link. */
export function generateTrackingToken() {
  return randomBytes(32).toString("base64url");
}

export function trackingLink(siteUrl: string, token: string) {
  return `${siteUrl.replace(/\/$/, "")}/track/${token}`;
}
