import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ListingForm } from "@/app/components/listing-form";
import { listCategories } from "@/lib/dal/categories";
import { getSessionSellerId } from "@/lib/auth/session";
import { getOwnedListing } from "@/lib/dal/listings";

async function EditListingContent({
  params,
  searchParams,
}: {
  params: Promise<{ listingId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    redirect("/sign-in");
  }

  const { listingId } = await params;
  const { error } = await searchParams;
  const listing = await getOwnedListing(listingId);
  if (!listing) {
    notFound();
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <h1 className="text-3xl font-semibold">Edit listing</h1>
      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <ListingForm listing={listing} categories={listCategories()} />
    </main>
  );
}

export default function EditListingPage({
  params,
  searchParams,
}: {
  params: Promise<{ listingId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-4 py-12">Loading listing...</p>}>
      <EditListingContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
