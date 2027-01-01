"use strict";

import type { PriceTier } from "@/lib/types";

export function determinePriceTier(
  quantity: number,
  wholesaleMinQuantity: number | null,
  cartonQuantity: number | null,
): PriceTier {
  // Check for carton mode first (exact carton quantity or multiple)
  if (cartonQuantity !== null && cartonQuantity > 0) {
    if (quantity % cartonQuantity === 0 && quantity >= cartonQuantity) {
      return "carton";
    }
  }
  if (wholesaleMinQuantity !== null && quantity >= wholesaleMinQuantity) {
    return "wholesale";
  }
  return "retail";
}

export function calculateUnitPrice(
  priceTier: PriceTier,
  retailPrice: number | null,
  wholesalePrice: number | null,
  cartonPrice: number | null,
  cartonQuantity: number | null,
): number | null {
  if (priceTier === "retail") {
    return retailPrice;
  }
  if (priceTier === "wholesale") {
    return wholesalePrice;
  }
  // carton tier - unit price is carton price divided by carton quantity
  if (cartonPrice !== null && cartonQuantity !== null && cartonQuantity > 0) {
    return cartonPrice / cartonQuantity;
  }
  return null;
}

export function calculateTotalPrice(
  priceTier: PriceTier,
  quantity: number,
  retailPrice: number | null,
  wholesalePrice: number | null,
  cartonPrice: number | null,
  cartonQuantity: number | null,
): number | null {
  if (priceTier === "retail") {
    return retailPrice !== null ? retailPrice * quantity : null;
  }
  if (priceTier === "wholesale") {
    return wholesalePrice !== null ? wholesalePrice * quantity : null;
  }
  // carton tier - total is carton_price * number of cartons
  if (cartonPrice !== null && cartonQuantity !== null && cartonQuantity > 0) {
    const cartonCount = quantity / cartonQuantity;
    if (Number.isInteger(cartonCount)) {
      return cartonPrice * cartonCount;
    }
  }
  return null;
}