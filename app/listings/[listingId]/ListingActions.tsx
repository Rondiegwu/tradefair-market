"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { startCheckoutAction } from "@/app/actions/orders";
import type { ListingWithDetails } from "@/lib/types";
import { formatNgn } from "@/lib/format/currency";
import {
  determinePriceTier,
  calculateUnitPrice,
  calculateTotalPrice,
} from "@/lib/utils/pricing";

function generateIdempotencyKey(): string {
  const timestamp = Date.now();
  const randomPart = Math.random().toString(36).substring(2, 15);
  return `client_${timestamp}_${randomPart}`;
}

function getOrCreateIdempotencyKey(): string {
  if (typeof window === "undefined") {
    return generateIdempotencyKey();
  }
  let key = sessionStorage.getItem("checkout_idempotency_key");
  if (!key) {
    key = generateIdempotencyKey();
    sessionStorage.setItem("checkout_idempotency_key", key);
  }
  return key;
}

function getBuyerEmail(): string {
  if (typeof window === "undefined") {
    return "";
  }
  return sessionStorage.getItem("checkout_buyer_email") ?? "";
}

export function ListingActions({ listing }: { listing: ListingWithDetails }) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const hasWhatsApp = listing.shop?.whatsappNumber;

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
  const total = calculateTotalPrice(
    priceTier,
    quantity,
    listing.price,
    listing.wholesalePrice,
    listing.cartonPrice,
    listing.cartonQuantity,
  );

  const canCheckout =
    listing.status === "published" &&
    listing.availability === "available" &&
    listing.price !== null &&
    listing.price > 0 &&
    (priceTier !== "wholesale" || (listing.wholesalePrice !== null && listing.wholesalePrice > 0 && listing.wholesaleMinQuantity !== null)) &&
    (priceTier !== "carton" || (listing.cartonPrice !== null && listing.cartonPrice > 0 && listing.cartonQuantity !== null));

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setIsLoading(true);

    const idempotencyKey = `checkout_${listing.id}_${getOrCreateIdempotencyKey()}`;
    const buyerEmail = getBuyerEmail();

    if (!buyerEmail) {
      // Prompt for email - in a real app you'd show a modal
      setActionError("Please set your email in sessionStorage or add email input to UI");
      setIsLoading(false);
      return;
    }

    const result = await startCheckoutAction(listing.id, quantity, idempotencyKey, buyerEmail);
    if (result.error) {
      setActionError(result.error);
      setIsLoading(false);
      return;
    }

    if (result.authorizationUrl) {
      // Redirect to Paystack authorization URL
      window.location.href = result.authorizationUrl;
      return;
    }

    if (result.orderId) {
      router.push(`/listings/${listing.id}/checkout/success?orderId=${result.orderId}`);
    }
    setIsLoading(false);
  };

  const buildWhatsAppMessage = () => {
    const tierLabel = priceTier === "retail" ? "Retail" : priceTier === "wholesale" ? "Wholesale" : "Carton";
    return `Hello, I'd like to order ${quantity} unit(s) of "${listing.title}" at the ${tierLabel} price of ${formatNgn(unitPrice ?? 0)} each. Total: ${formatNgn(total ?? 0)}.`;
  };

  const whatsappUrl = hasWhatsApp
    ? `https://wa.me/${listing.shop?.whatsappNumber?.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(buildWhatsAppMessage())}`
    : null;

  if (!canCheckout) {
    return (
      <div className="flex flex-col gap-3">
        {listing.status === "draft" && (
          <p className="text-sm text-zinc-600">This listing is a draft and cannot be ordered.</p>
        )}
        {listing.availability === "unavailable" && (
          <p className="text-sm text-zinc-600">This item is currently unavailable.</p>
        )}
        {listing.price === null || listing.price <= 0 ? (
          <p className="text-sm text-zinc-600">Retail price is not set.</p>
        ) : listing.wholesalePrice === null || listing.wholesalePrice <= 0 ? (
          <p className="text-sm text-zinc-600">Wholesale price is not set.</p>
        ) : listing.wholesaleMinQuantity === null ? (
          <p className="text-sm text-zinc-600">Wholesale minimum quantity is not set.</p>
        ) : listing.cartonPrice === null || listing.cartonPrice <= 0 ? (
          <p className="text-sm text-zinc-600">Carton price is not set.</p>
        ) : listing.cartonQuantity === null ? (
          <p className="text-sm text-zinc-600">Units per carton is not set.</p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Quantity Selector */}
      <div className="flex flex-col gap-1">
        <label htmlFor="listing-quantity" className="text-sm font-medium">
          Quantity
        </label>
        <input
          id="listing-quantity"
          type="number"
          min="1"
          value={quantity}
          onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black w-32"
          disabled={isLoading}
        />
      </div>

      {/* Price Summary */}
      <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3">
        <dl className="grid gap-2 sm:grid-cols-2 text-sm">
          <dt className="text-zinc-600">Price tier</dt>
          <dd className="font-semibold capitalize">{priceTier}</dd>
          <dt className="text-zinc-600">Unit price</dt>
          <dd className="font-semibold">{unitPrice !== null ? formatNgn(unitPrice) : "—"}</dd>
          <dt className="text-zinc-600">Total</dt>
          <dd className="font-semibold text-zinc-900 text-lg">{total !== null && total > 0 ? formatNgn(total) : "—"}</dd>
        </dl>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col gap-3 sm:flex-row">
        {/* Paystack Checkout */}
        <form onSubmit={handleCheckout} className="flex-1">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-md bg-zinc-900 px-4 py-2 font-medium text-white disabled:opacity-60"
          >
            {isLoading ? "Starting checkout..." : `Pay ${formatNgn(total ?? 0)} with Paystack`}
          </button>
          {actionError && (
            <p role="alert" className="mt-2 text-sm text-red-700 text-center">{actionError}</p>
          )}
        </form>

        {/* WhatsApp Order */}
        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full rounded-md border border-zinc-300 bg-white px-4 py-2 font-medium text-center text-zinc-900 hover:bg-zinc-50"
          >
            Order on WhatsApp
          </a>
        ) : (
          <button
            type="button"
            disabled
            className="w-full rounded-md border border-zinc-300 bg-zinc-100 px-4 py-2 font-medium text-center text-zinc-500"
          >
            Vendor has no WhatsApp number
          </button>
        )}
      </div>
    </div>
  );
}
