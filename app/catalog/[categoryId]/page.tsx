import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import {
  getCategoryById,
  getCategoryPath,
  listChildCategories,
} from "@/lib/dal/categories";
import { listPublishedListingsForCategory } from "@/lib/dal/listings";
import type { ListingWithDetails } from "@/lib/types";

async function CategoryCatalogContent({
  params,
}: {
  params: Promise<{ categoryId: string }>;
}) {
  const { categoryId } = await params;
  await connection();
  const category = getCategoryById(categoryId);
  if (!category) {
    notFound();
  }

  const path = getCategoryPath(category.id);
  const children = listChildCategories(category.id);

  const categoryIds = new Set([category.id, ...children.map((c) => c.id)]);
  const listingMap = new Map<string, ListingWithDetails>();
  for (const cid of categoryIds) {
    const listings = listPublishedListingsForCategory(cid);
    for (const listing of listings) {
      listingMap.set(listing.id, listing);
    }
  }
  const listings = Array.from(listingMap.values());

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <p className="text-sm text-zinc-600">{path.names.join(" / ")}</p>
      <h1 className="text-3xl font-semibold">{category.name}</h1>
      {children.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-medium">Child categories</h2>
          <ul className="flex flex-col gap-2">
            {children.map((child) => (
              <li key={child.id}>
                <Link href={`/catalog/${child.id}`} className="underline">
                  {child.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Active listings</h2>
        {listings.length === 0 ? (
          <p>No active listings match this category.</p>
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

export default function CategoryCatalogPage({
  params,
}: {
  params: Promise<{ categoryId: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-4 py-12">Loading category...</p>}>
      <CategoryCatalogContent params={params} />
    </Suspense>
  );
}