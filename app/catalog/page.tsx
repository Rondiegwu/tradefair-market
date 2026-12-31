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
      <section aria-labelledby="browse-categories-heading" className="flex flex-col gap-3">
        <h2 id="browse-categories-heading" className="text-lg font-medium">Browse by category</h2>
        {categories.length === 0 ? (
          <p className="text-zinc-600">No categories are available yet.</p>
        ) : (
          <ul className="flex flex-col gap-2" aria-label="Categories">
            {categories.map((category) => (
              <li key={category.id}>
                <Link href={`/catalog/${category.id}`} className="underline">
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="active-listings-heading" className="flex flex-col gap-3">
        <h2 id="active-listings-heading" className="text-lg font-medium">Active listings</h2>
        {listings.length === 0 ? (
          <p className="text-zinc-600">No active listings are available at this time.</p>
        ) : (
          <ul className="flex flex-col gap-3" aria-label="Active listings">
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