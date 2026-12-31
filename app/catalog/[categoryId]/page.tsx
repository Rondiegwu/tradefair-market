import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import {
  getCategoryById,
  getCategoryPath,
  listChildCategories,
} from "@/lib/dal/categories";
import { listActiveListingsForCategory } from "@/lib/dal/listings";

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
  const listings = listActiveListingsForCategory(category.id);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <p className="text-sm text-zinc-600" aria-label="Category path">{path.names.join(" / ")}</p>
      <h1 className="text-3xl font-semibold">{category.name}</h1>
      {children.length > 0 ? (
        <section aria-labelledby="child-categories-heading" className="flex flex-col gap-3">
          <h2 id="child-categories-heading" className="text-lg font-medium">Child categories</h2>
          <ul className="flex flex-col gap-2" aria-label="Child categories">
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
      <section aria-labelledby="active-listings-heading" className="flex flex-col gap-3">
        <h2 id="active-listings-heading" className="text-lg font-medium">Active listings</h2>
        {listings.length === 0 ? (
          <p className="text-zinc-600">No active listings match this category.</p>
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