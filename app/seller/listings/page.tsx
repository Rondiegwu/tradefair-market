import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionSellerId } from "@/lib/auth/session";
import { listSellerListings } from "@/lib/dal/listings";

async function SellerListingsContent() {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    redirect("/sign-in");
  }

  const listings = await listSellerListings();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-semibold">My listings</h1>
        <Link
          href="/seller/listings/new"
          className="rounded-md bg-zinc-900 px-4 py-2 text-center font-medium text-white"
        >
          New listing
        </Link>
      </div>
      {listings.length === 0 ? (
        <p>You have no listings yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {listings.map((listing) => (
            <li
              key={listing.id}
              className="rounded-md border border-zinc-200 bg-white p-4"
            >
              <p className="font-medium">{listing.title ?? "Untitled draft"}</p>
              <p className="text-sm text-zinc-600">
                {listing.status === "published" ? "Published" : "Draft"}
              </p>
              <div className="mt-2 flex gap-3 text-sm">
                <Link href={`/seller/listings/${listing.id}/edit`} className="underline">
                  Edit
                </Link>
                {listing.status === "published" ? (
                  <Link href={`/listings/${listing.id}`} className="underline">
                    View
                  </Link>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

export default function SellerListingsPage() {
  return (
    <Suspense fallback={<p className="px-4 py-12">Loading listings...</p>}>
      <SellerListingsContent />
    </Suspense>
  );
}
