import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  getCategoryById,
  getCategoryPath,
  listChildCategories,
} from "@/lib/dal/categories";
import { listPublishedListingsForCategory } from "@/lib/dal/listings";

async function CategoryContent({
  params,
}: {
  params: Promise<{ categoryId: string }>;
}) {
  const { categoryId } = await params;
  await connection();
  const category = getCategoryById(categoryId);
  if (!category) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-12">
        <h1 className="text-3xl font-semibold">Category not available</h1>
        <p>This category is not in the catalog.</p>
      </main>
    );
  }

  const path = getCategoryPath(category.id);
  const children = listChildCategories(category.id);
  const listings = listPublishedListingsForCategory(category.id);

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
                <Link href={`/categories/${child.id}`} className="underline">
                  {child.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Published listings</h2>
        {listings.length === 0 ? (
          <p>No published listings are in this category yet.</p>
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

export default function CategoryPage({
  params,
}: {
  params: Promise<{ categoryId: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-4 py-12">Loading category...</p>}>
      <CategoryContent params={params} />
    </Suspense>
  );
}
