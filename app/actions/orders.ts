"use server";

import { revalidatePath } from "next/cache";
import { getListingById } from "@/lib/dal/listings";
import { createOrder } from "@/lib/dal/orders";
import { recordPayment } from "@/lib/dal/payments";

export async function startCheckoutAction(
  listingId: string,
  quantity: number,
  priceTier: string,
  unitPrice: number,
  total: number,
): Promise<{ orderId?: string; error?: string }> {
  const listing = getListingById(listingId);
  if (!listing) {
    return { error: "That listing is not available." };
  }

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
  return { orderId: result.order.id };
}

export async function recordPaymentAction(
  orderId: string,
  amount: number,
  outcome: string,
): Promise<{ error?: string }> {
  const result = recordPayment(orderId, amount, outcome);
  if (!result.payment) {
    return { error: result.error };
  }
  return {};
}
