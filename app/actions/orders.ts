"use server";

import { revalidatePath } from "next/cache";
import { getListingById } from "@/lib/dal/listings";
import { getProductById } from "@/lib/dal/products";
import {
  createOrderWithIdempotency,
  updateOrderPaystackInfo,
  getOrder,
} from "@/lib/dal/orders";
import { validateAndReserveStock } from "@/lib/dal/products";
import { recordPayment, getPaymentByReference } from "@/lib/dal/payments";
import { ngnToKobo, verifyPaystackTransaction } from "@/lib/payments/paystack-verify";
import { nairaToKobo } from "@/lib/format/currency";
import type { PaymentOutcome, PriceTier } from "@/lib/types";
import {
  determinePriceTier,
  calculateUnitPrice,
  calculateTotalPrice,
} from "@/lib/utils/pricing";

// Generate a unique Paystack reference
function generatePaystackReference(): string {
  const timestamp = Date.now();
  const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `tf_${timestamp}_${randomPart}`;
}

// Initialize Paystack transaction
async function initializePaystackTransaction(
  email: string,
  amountKobo: number,
  reference: string,
  callbackUrl: string,
  metadata: Record<string, unknown>
): Promise<{ authorizationUrl: string; accessCode: string; paystackReference: string } | { error: string }> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return { error: "Paystack secret key not configured." };
  }

  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: amountKobo,
      reference,
      currency: "NGN",
      callback_url: callbackUrl,
      metadata,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    return { error: `Paystack initialization failed: ${response.status} ${errorText}` };
  }

  const data = await response.json();
  if (!data.status) {
    return { error: data.message ?? "Paystack initialization failed" };
  }

  return {
    authorizationUrl: data.data.authorization_url,
    accessCode: data.data.access_code,
    paystackReference: data.data.reference,
  };
}

export async function startCheckoutAction(
  listingId: string,
  quantity: number,
  idempotencyKey: string,
  buyerEmail: string,
): Promise<{ orderId?: string; authorizationUrl?: string; error?: string }> {
  // Validate quantity
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { error: "Quantity must be a whole number of at least 1." };
  }

  // Validate idempotency key
  if (!idempotencyKey || idempotencyKey.length < 16) {
    return { error: "Invalid idempotency key." };
  }

  // Validate buyer email
  if (!buyerEmail || !buyerEmail.includes("@")) {
    return { error: "Valid buyer email is required." };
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

  const priceTier = determinePriceTier(
    quantity,
    listing.wholesaleMinQuantity,
    listing.cartonQuantity,
  );
  const unitPrice = calculateUnitPrice(
    priceTier,
    listing.price,
    listing.wholesalePrice,
    listing.cartonPrice,
    listing.cartonQuantity,
  );
  const totalPrice = calculateTotalPrice(
    priceTier,
    quantity,
    listing.price,
    listing.wholesalePrice,
    listing.cartonPrice,
    listing.cartonQuantity,
  );

  // Validate pricing based on tier
  if (priceTier === "wholesale") {
    if (listing.wholesalePrice === null || listing.wholesalePrice <= 0) {
      return { error: "Wholesale price is not set for this listing." };
    }
    if (listing.wholesaleMinQuantity === null || listing.wholesaleMinQuantity < 2) {
      return { error: "Wholesale minimum quantity is not set for this listing." };
    }
    if (unitPrice === null || totalPrice === null) {
      return { error: "Wholesale price is not available for this listing." };
    }
  } else if (priceTier === "carton") {
    if (listing.cartonPrice === null || listing.cartonPrice <= 0) {
      return { error: "Carton price is not set for this listing." };
    }
    if (listing.cartonQuantity === null || listing.cartonQuantity < 2) {
      return { error: "Units per carton is not set for this listing." };
    }
    if (unitPrice === null || totalPrice === null) {
      return { error: "Carton price is not available for this listing." };
    }
    // Ensure quantity is a multiple of carton quantity
    if (quantity % listing.cartonQuantity !== 0) {
      return { error: `Quantity must be a multiple of ${listing.cartonQuantity} for carton pricing.` };
    }
  } else if (unitPrice === null || totalPrice === null) {
    return { error: "Retail price is not available for this listing." };
  }

  // Check if listing has a corresponding product with stock/MOQ constraints
  const product = getProductById(listingId);
  if (product) {
    // Validate MOQ
    if (quantity < product.moq) {
      return { error: `Quantity must be at least the MOQ of ${product.moq}.` };
    }
    // Validate stock
    if (quantity > product.stockQty) {
      return { error: `Quantity exceeds available stock of ${product.stockQty}.` };
    }
    // Reserve stock atomically (only for active products)
    if (product.status === "active") {
      const reserveResult = validateAndReserveStock(listingId, quantity);
      if (!reserveResult.success) {
        return { error: reserveResult.error };
      }
    }
  }

  // Convert Naira prices to kobo (server-side authoritative)
  const unitPriceKobo = nairaToKobo(unitPrice);
  const totalKobo = nairaToKobo(totalPrice);

  // Build callback URL from server-configured APP_URL
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const callbackUrl = `${appUrl}/listings/${listingId}/checkout/success`;

  // Create or retrieve idempotent order
  const paystackReference = generatePaystackReference();
  const orderResult = createOrderWithIdempotency(
    listingId,
    listing.ownerId,
    quantity,
    priceTier,
    unitPrice,
    totalPrice, // Keep total in NGN for order record
    "NGN", // Currency for Paystack
    `checkout_${listingId}_${idempotencyKey}`, // Internal idempotency key
  );

  if (orderResult.error) {
    return { error: orderResult.error };
  }

  const order = orderResult.order!;

  // If order already exists (replay), check if we already have Paystack info
  if (orderResult.exists && order.authorizationUrl) {
    return { orderId: order.id, authorizationUrl: order.authorizationUrl };
  }

  // Initialize Paystack transaction
  const initResult = await initializePaystackTransaction(
    buyerEmail,
    totalKobo,
    paystackReference,
    callbackUrl,
    {
      orderId: order.id,
      listingId,
      quantity,
      priceTier,
      cartonQuantity: listing.cartonQuantity,
      idempotencyKey: `checkout_${listingId}_${idempotencyKey}`,
    }
  );

  if ("error" in initResult) {
    return { error: initResult.error };
  }

  // Store Paystack info on order
  const updateResult = updateOrderPaystackInfo(
    order.id,
    initResult.paystackReference,
    initResult.authorizationUrl,
    initResult.accessCode
  );

  if (updateResult.error) {
    return { error: updateResult.error };
  }

  revalidatePath(`/listings/${listingId}/checkout`);
  revalidatePath(`/listings/${listingId}`);
  revalidatePath("/catalog");
  revalidatePath("/catalog/[categoryId]", "page");
  if (listing.categoryId) {
    revalidatePath(`/catalog/${listing.categoryId}`);
  }

  return { orderId: order.id, authorizationUrl: initResult.authorizationUrl };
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
