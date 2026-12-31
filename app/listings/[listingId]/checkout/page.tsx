import { unstable_noStore } from "next/cache";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getVisibleListing } from "@/lib/dal/listings";
import { CheckoutForm } from "./CheckoutForm";

async function CheckoutPageContent({
  params,
}: {
  params: Promise<{ listingId: string }>;
}) {
  unstable_noStore();
  const { listingId } = await params;
  const listing = await getVisibleListing(listingId);
  if (!listing) {
    notFound();
  }

  // Check if listing can be checked out
  if (
    listing.status === "draft" ||
    listing.availability === "unavailable" ||
    listing.price === null ||
    listing.price <= 0 ||
    listing.wholesalePrice === null ||
    listing.wholesalePrice <= 0 ||
    listing.wholesaleMinQuantity === null
  ) {
    notFound();
  }

  return (
    <Suspense fallback={<p className="px-4 py-12">Loading checkout...</p>}>
      <CheckoutForm listing={listing} />
    </Suspense>
  );
}

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ listingId: string }>;
}) {
  return <CheckoutPageContent params={params} />;
}
