import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { listTopLevelCategories } from "@/lib/dal/categories";

async function CategoriesContent() {
  await connection();
  const categories = listTopLevelCategories();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <h1 className="text-3xl font-semibold">Categories</h1>
      {categories.length === 0 ? (
        <p>No categories are available yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {categories.map((category) => (
            <li key={category.id}>
              <Link
                href={`/categories/${category.id}`}
                className="block rounded-md border border-zinc-200 bg-white px-4 py-3 font-medium underline"
              >
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<p className="px-4 py-12">Loading categories...</p>}>
      <CategoriesContent />
    </Suspense>
  );
}
