import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getVisibleListing } from "@/lib/dal/listings";

async function CheckoutContent({
  params,
}: {
  params: Promise<{ listingId: string }>;
}) {
  const { listingId } = await params;
  const listing = await getVisibleListing(listingId);
  if (!listing) {
    notFound();
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <p className="text-sm text-zinc-600">Sold by {listing.owner.displayName}</p>
      <h1 className="text-3xl font-semibold">
        {listing.title ?? "Untitled listing"}
      </h1>
      <p className="text-xl">
        {listing.price !== null ? `$${listing.price.toFixed(2)} USD` : "Price not set"}
      </p>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Checkout</h2>
        <p>Start Paystack checkout for the quantity and price tier above.</p>
      </section>
    </main>
  );
}

export default function CheckoutPage({
  params,
}: {
  params: Promise<{ listingId: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-4 py-12">Loading checkout...</p>}>
      <CheckoutContent params={params} />
    </Suspense>
  );
}