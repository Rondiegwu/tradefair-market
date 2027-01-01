import { unstable_noStore } from "next/cache";
import { notFound } from "next/navigation";
import { getOrder, getOrderByPaystackReference } from "@/lib/dal/orders";
import { getListingById } from "@/lib/dal/listings";
import { getPaymentByReference } from "@/lib/dal/payments";
import { redirect } from "next/navigation";
import Link from "next/link";

interface PageProps {
  params: Promise<{ listingId: string }>;
  searchParams: Promise<{ orderId?: string; reference?: string }>;
}

async function CheckoutSuccessContent({
  params,
  searchParams,
}: PageProps) {
  unstable_noStore();
  const { listingId } = await params;
  const { orderId, reference } = await searchParams;

  const listing = await getListingById(listingId);
  if (!listing) {
    notFound();
  }

  // Determine which order to look up
  let order = null;
  if (orderId) {
    order = getOrder(orderId);
  } else if (reference) {
    // Look up order by Paystack reference
    const orderByRef = getOrderByPaystackReference(reference);
    if (orderByRef) {
      order = orderByRef;
    }
  }

  if (!order) {
    // Could also check for payment by reference if no order found
    if (reference) {
      const payment = getPaymentByReference(reference);
      if (payment) {
        order = getOrder(payment.orderId);
      }
    }
  }

  if (!order) {
    notFound();
  }

  // Verify this order belongs to the listing
  if (order.listingId !== listingId) {
    notFound();
  }

  // Determine status display
  const isPaid = order.status === "paid";
  const isPending = order.status === "pending";
  const isFailed = order.status === "failed" || order.status === "cancelled";

  // If paid, we could optionally verify with Paystack here
  // but the webhook should have already updated the status

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <Link
        href={`/listings/${listingId}`}
        className="underline self-start"
      >
        ← Back to {listing.title ?? "listing"}
      </Link>

      <div className="flex flex-col gap-4">
        <div className="rounded-md border border-zinc-200 bg-white p-6">
          <h1 className="text-2xl font-semibold">
            {isPaid
              ? "Payment Successful!"
              : isPending
              ? "Payment Pending"
              : "Payment Not Completed"}
          </h1>
          <p className="mt-2 text-zinc-600">
            {isPaid
              ? "Your payment has been confirmed. Thank you for your order!"
              : isPending
              ? "We are verifying your payment. This usually takes a few moments."
              : "Your payment was not completed. Please try again or contact support."}
          </p>

          <dl className="mt-4 grid gap-2 sm:grid-cols-2 text-sm">
            <div>
              <dt className="font-medium text-zinc-600">Order ID</dt>
              <dd className="font-mono text-zinc-900">{order.id}</dd>
            </div>
            <div>
              <dt className="font-medium text-zinc-600">Status</dt>
              <dd className={`font-medium ${isPaid ? "text-green-700" : isPending ? "text-yellow-700" : "text-red-700"}`}>{order.status}</dd>
            </div>
            <div>
              <dt className="font-medium text-zinc-600">Amount</dt>
              <dd className="font-medium text-zinc-900">
                {order.currency === "NGN"
                  ? `₦${(order.total / 100).toLocaleString("en-NG", { minimumFractionDigits: 2 })}`
                  : `$${order.total.toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-zinc-600">Quantity</dt>
              <dd className="font-medium text-zinc-900">{order.quantity}</dd>
            </div>
            {order.paystackReference && (
              <div className="sm:col-span-2">
                <dt className="font-medium text-zinc-600">Paystack Reference</dt>
                <dd className="font-mono text-sm text-zinc-900 break-all">{order.paystackReference}</dd>
              </div>
            )}
          </dl>

          {isPaid && (
            <div className="mt-4 p-4 rounded-md bg-green-50 border border-green-200">
              <p className="font-medium text-green-800">Your order has been confirmed!</p>
              <p className="text-sm text-green-700 mt-1">
                You will receive a confirmation email shortly. The seller has been notified.
              </p>
            </div>
          )}

          {isPending && (
            <div className="mt-4 p-4 rounded-md bg-yellow-50 border border-yellow-200">
              <p className="font-medium text-yellow-800">Payment is being verified...</p>
              <p className="text-sm text-yellow-700 mt-1">
                Please wait a moment and refresh this page. If the status doesn&apos;t update within a few minutes,
                please contact support with your order ID.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="mt-2 text-sm font-medium text-yellow-800 underline"
              >
                Refresh to check status
              </button>
            </div>
          )}

          {isFailed && (
            <div className="mt-4 p-4 rounded-md bg-red-50 border border-red-200">
              <p className="font-medium text-red-800">Payment was not completed.</p>
              <p className="text-sm text-red-700 mt-1">
                Your payment could not be processed. This might be due to insufficient funds,
                network issues, or the payment was cancelled.
              </p>
              <div className="mt-3">
                <Link
                  href={`/listings/${listing.id}/checkout`}
                  className="text-sm font-medium text-zinc-900 underline"
                >
                  Try checkout again
                </Link>
              </div>
            </div>
          )}
        </div>

        <p className="text-sm text-zinc-500 text-center">
          Order placed: {new Date(order.createdAt).toLocaleString()}
        </p>
      </div>
    </main>
  );
}

export default async function CheckoutSuccessPage({
  params,
  searchParams,
}: PageProps) {
  return <CheckoutSuccessContent params={params} searchParams={searchParams} />;
}
