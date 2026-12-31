import type { Availability, MarketZone, VerificationStatus } from "@/lib/types";

export const MARKETPLACE_CURRENCY = "USD" as const;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export const MARKET_ZONES = ["Trade Fair", "Balogun"] as const;

export function trimToNull(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function parsePrice(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string" || value.trim() === "") {
    return null;
  }
  const price = Number(value);
  return Number.isFinite(price) ? price : null;
}

export function parseInteger(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string" || value.trim() === "") {
    return null;
  }
  const num = Number(value);
  return Number.isInteger(num) ? num : null;
}

export function parseAvailability(
  value: FormDataEntryValue | null,
): Availability | null {
  if (value === "available" || value === "unavailable") {
    return value;
  }
  return null;
}

export function parseMarketZone(
  value: FormDataEntryValue | null,
): MarketZone | null {
  if (value === "Trade Fair" || value === "Balogun") {
    return value;
  }
  return null;
}

export function parseVerificationStatus(
  value: FormDataEntryValue | null,
): VerificationStatus | null {
  if (value === "verified" || value === "unverified") {
    return value;
  }
  return null;
}

export function detectPhotoType(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}
