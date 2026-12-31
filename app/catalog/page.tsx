import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { listTopLevelCategories } from "@/lib/dal/categories";
import { listActiveListings } from "@/lib/dal/listings";

async function CatalogContent() {
  await connection();
  const categories = listTopLevelCategories();
  const listings = listActiveListings();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <h1 className="text-3xl font-semibold">Catalog</h1>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Browse by category</h2>
        <ul className="flex flex-col gap-2">
          {categories.map((category) => (
            <li key={category.id}>
              <Link href={`/catalog/${category.id}`} className="underline">
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Active listings</h2>
        {listings.length === 0 ? (
          <p>No active listings are available yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {listings.map((listing) => (
              <li key={listing.id}>
                <Link href={`/listings/${listing.id}`} className="underline">
                  {listing.title ?? "Untitled listing"}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default function CatalogPage() {
  return (
    <Suspense fallback={<p className="px-4 py-12">Loading catalog...</p>}>
      <CatalogContent />
    </Suspense>
  );
}