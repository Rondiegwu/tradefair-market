"use server";

import { revalidatePath } from "next/cache";
import { getListingById } from "@/lib/dal/listings";
import { createOrder, getOrder } from "@/lib/dal/orders";
import { recordPayment, getPaymentByReference } from "@/lib/dal/payments";
import { ngnToKobo, verifyPaystackTransaction } from "@/lib/payments/paystack-verify";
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
  // (1) Trim and validate reference
  const cleanRef = reference.trim();
  if (!cleanRef) {
    return { error: "Payment reference is required." };
  }

  // (2) Check getPaymentByReference first
  const existingPayment = getPaymentByReference(cleanRef);
  if (existingPayment) {
    if (existingPayment.orderId === orderId) {
      // Already recorded for the same order - idempotent success
      return {};
    }
    // Reference belongs to a different order
    return { error: "Payment reference already used for a different order." };
  }

  // (3) Look up the order
  const order = getOrder(orderId);
  if (!order) {
    return { error: "Order not found." };
  }

  // (4) When outcome === "paid", verify with Paystack
  if (outcome === "paid") {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) {
      return { error: "Paystack secret key not configured." };
    }

    const expectedKobo = ngnToKobo(order.total);
    const verification = await verifyPaystackTransaction(secretKey, cleanRef, expectedKobo);
    if (!verification.verified) {
      return { error: verification.error ?? "Paystack verification failed." };
    }
  }

  // Use order.total as the amount for recordPayment
  const result = recordPayment(orderId, order.total, outcome, cleanRef);
  if (!result.payment) {
    return { error: result.error };
  }
  return {};
}
