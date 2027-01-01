"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { startCheckoutAction } from "@/app/actions/orders";
import type { ListingWithDetails } from "@/lib/types";

function formatNGN(amount: number): string {
  return `₦${amount.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Generate a client-side idempotency key (stored in sessionStorage for this session)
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

function setBuyerEmail(email: string) {
  if (typeof window !== "undefined") {
    sessionStorage.setItem("checkout_buyer_email", email);
  }
}

export function CheckoutForm({ listing }: { listing: ListingWithDetails }) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [buyerEmail, setBuyerEmailState] = useState("");
  const [showEmailInput, setShowEmailInput] = useState(false);

  const priceTier = listing.wholesaleMinQuantity !== null && quantity >= listing.wholesaleMinQuantity
    ? "wholesale" as const
    : "retail" as const;
  const unitPrice = priceTier === "retail" ? listing.price : listing.wholesalePrice;
  const total = unitPrice !== null ? unitPrice * quantity : 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setIsLoading(true);

    const idempotencyKey = getOrCreateIdempotencyKey();
    const email = buyerEmail || getBuyerEmail();

    if (!email) {
      setActionError("Please enter your email address to proceed with checkout.");
      setShowEmailInput(true);
      setIsLoading(false);
      return;
    }

    const result = await startCheckoutAction(listing.id, quantity, `checkout_${listing.id}_${generateIdempotencyKey()}`, email);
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

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBuyerEmailState(e.target.value);
    setBuyerEmail(e.target.value);
  };

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <p className="text-sm text-zinc-600">Sold by {listing.owner.displayName}</p>
      <h1 className="text-3xl font-semibold">
        {listing.title ?? "Untitled listing"}
      </h1>

      <section aria-labelledby="checkout-summary-heading" className="flex flex-col gap-3 rounded-md border border-zinc-200 bg-zinc-50 p-4">
        <h2 id="checkout-summary-heading" className="text-lg font-medium">Order summary</h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-medium text-zinc-600">Price tier</dt>
            <dd className="text-lg font-semibold capitalize">{priceTier}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-zinc-600">Unit price</dt>
            <dd className="text-lg font-semibold">
              {unitPrice !== null ? formatNGN(unitPrice) : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-zinc-600">Quantity</dt>
            <dd className="text-lg font-semibold">{quantity}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-zinc-600">Total</dt>
            <dd className="text-xl font-semibold text-zinc-900">
              {total > 0 ? formatNGN(total) : "—"}
            </dd>
          </div>
        </dl>
        <p className="text-sm text-zinc-600">
          {priceTier === "retail"
            ? `Wholesale price applies from ${listing.wholesaleMinQuantity} units.`
            : `Retail price applies below ${listing.wholesaleMinQuantity} units.`}
        </p>
      </section>

      <section aria-labelledby="checkout-quantity-heading" className="flex flex-col gap-3">
        <h2 id="checkout-quantity-heading" className="text-lg font-medium">Choose quantity</h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {actionError && (
            <p role="alert" className="text-sm text-red-700">{actionError}</p>
          )}
          <div className="flex flex-col gap-1">
            <label htmlFor="quantity" className="text-sm font-medium">
              Quantity
            </label>
            <input
              id="quantity"
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
              className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black w-32"
              disabled={isLoading}
            />
          </div>
          
          {showEmailInput && (
            <div className="flex flex-col gap-1">
              <label htmlFor="buyerEmail" className="text-sm font-medium">
                Your Email (for Paystack receipt)
              </label>
              <input
                id="buyerEmail"
                type="email"
                value={buyerEmail}
                onChange={handleEmailChange}
                placeholder="you@example.com"
                className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black"
                disabled={isLoading}
                required
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || total === 0}
            className="rounded-md bg-zinc-900 px-4 py-2 font-medium text-white disabled:opacity-60"
          >
            {isLoading ? "Starting checkout..." : `Pay ${formatNGN(total)} with Paystack`}
          </button>
        </form>
      </section>

      <Link
        href={`/listings/${listing.id}`}
        className="underline"
      >
        ← Back to listing
      </Link>
    </main>
  );
}
