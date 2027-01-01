import type { Availability, MarketZone, VerificationStatus, ProductStatus, ProductInput } from "@/lib/types";

export const MARKETPLACE_CURRENCY = "USD" as const;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export const MARKET_ZONES = ["Trade Fair", "Balogun"] as const;

// USD to NGN exchange rate (approximate, should be configurable in production)
export const USD_TO_NGN_RATE = 1550;

// Convert USD amount to NGN kobo (integer)
export function usdToNgbKobo(usdAmount: number): number {
  return Math.round(usdAmount * USD_TO_NGN_RATE * 100);
}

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

// Product validation helpers
export function validateProductInput(input: ProductInput): string | null {
  if (!input.title || input.title.trim().length === 0) {
    return "Title is required.";
  }
  if (!input.slug || input.slug.trim().length === 0) {
    return "Slug is required.";
  }
  if (!/^[a-z0-9-]+$/.test(input.slug)) {
    return "Slug must contain only lowercase letters, numbers, and hyphens.";
  }
  if (!input.sku || input.sku.trim().length === 0) {
    return "SKU is required.";
  }
  if (!input.category || input.category.trim().length === 0) {
    return "Category is required.";
  }
  if (!Number.isInteger(input.unitPriceKobo) || input.unitPriceKobo < 0) {
    return "Unit price (kobo) must be a non-negative integer.";
  }
  if (!Number.isInteger(input.moq) || input.moq < 1) {
    return "Minimum order quantity (MOQ) must be an integer of at least 1.";
  }
  if (input.stockQty !== undefined && (!Number.isInteger(input.stockQty) || input.stockQty < 0)) {
    return "Stock quantity must be a non-negative integer.";
  }
  if (input.status && !["draft", "active", "pending_review", "archived"].includes(input.status)) {
    return "Invalid product status.";
  }
  if (input.currency && input.currency !== "NGN") {
    return "Currency must be NGN.";
  }
  return null;
}

export function parseProductStatus(value: FormDataEntryValue | null): ProductStatus | null {
  if (value === "draft" || value === "active" || value === "pending_review" || value === "archived") {
    return value;
  }
  return null;
}

// Atomic stock deduction helper for use in transactions
export function buildStockDeductionSQL(
  productId: string,
  quantity: number
): { sql: string; params: (string | number)[] } {
  return {
    sql: `UPDATE products SET stock_qty = stock_qty - ? WHERE id = ? AND status = 'active' AND stock_qty >= ?`,
    params: [quantity, productId, quantity],
  };
}

// Validate order quantity against product constraints
export function validateOrderQuantity(
  quantity: number,
  moq: number,
  stockQty: number
): string | null {
  if (!Number.isInteger(quantity) || quantity < 1) {
    return "Quantity must be a whole number of at least 1.";
  }
  if (quantity < moq) {
    return `Quantity must be at least the MOQ of ${moq}.`;
  }
  if (quantity > stockQty) {
    return `Quantity exceeds available stock of ${stockQty}.`;
  }
  return null;
}
