"use server";

import { revalidatePath } from "next/cache";
import { getListingById } from "@/lib/dal/listings";
import { createOrder } from "@/lib/dal/orders";
import { recordPayment } from "@/lib/dal/payments";
import type { PaymentOutcome, PriceTier } from "@/lib/types";

function determinePriceTier(
  quantity: number,
  wholesaleMinQuantity: number | null,
): PriceTier {
  if (wholesaleMinQuantity !== null && quantity >= wholesaleMinQuantity) {
    return "wholesale";
  }
  return "retail";
}

function calculateUnitPrice(
  priceTier: PriceTier,
  retailPrice: number | null,
  wholesalePrice: number | null,
): number | null {
  if (priceTier === "retail") {
    return retailPrice;
  }
  return wholesalePrice;
}

export async function startCheckoutAction(
  listingId: string,
  quantity: number,
): Promise<{ orderId?: string; error?: string }> {
  // Validate quantity
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { error: "Quantity must be a whole number of at least 1." };
  }

  const listing = getListingById(listingId);
  if (!listing) {
    return { error: "That listing is not available." };
  }

  // Refuse drafts
  if (listing.status === "draft") {
    return { error: "This listing is not available for checkout." };
  }

  // Refuse unavailable listings
  if (listing.availability === "unavailable") {
    return { error: "This item is currently unavailable." };
  }

  // Require retail price for all checkouts
  if (listing.price === null || listing.price <= 0) {
    return { error: "Retail price is not set for this listing." };
  }

  const priceTier = determinePriceTier(quantity, listing.wholesaleMinQuantity);
  const unitPrice = calculateUnitPrice(
    priceTier,
    listing.price,
    listing.wholesalePrice,
  );

  // Only validate wholesale pricing when the tier is wholesale
  if (priceTier === "wholesale") {
    if (listing.wholesalePrice === null || listing.wholesalePrice <= 0) {
      return { error: "Wholesale price is not set for this listing." };
    }
    if (listing.wholesaleMinQuantity === null || listing.wholesaleMinQuantity < 2) {
      return { error: "Wholesale minimum quantity is not set for this listing." };
    }
    if (unitPrice === null) {
      return { error: "Wholesale price is not available for this listing." };
    }
  } else if (unitPrice === null) {
    return { error: "Retail price is not available for this listing." };
  }

  const total = unitPrice * quantity;

  const result = createOrder(
    listingId,
    listing.ownerId,
    quantity,
    priceTier,
    unitPrice,
    total,
  );
  if (!result.order) {
    return { error: result.error };
  }
  revalidatePath(`/listings/${listingId}/checkout`);
  revalidatePath(`/listings/${listingId}`);
  revalidatePath("/catalog");
  revalidatePath("/catalog/[categoryId]", "page");
  if (listing.categoryId) {
    revalidatePath(`/catalog/${listing.categoryId}`);
  }
  return { orderId: result.order.id };
}

export async function recordPaymentAction(
  orderId: string,
  amount: number,
  outcome: PaymentOutcome,
  reference: string,
): Promise<{ error?: string }> {
  const result = recordPayment(orderId, amount, outcome, reference);
  if (!result.payment) {
    return { error: result.error };
  }
  return {};
}
