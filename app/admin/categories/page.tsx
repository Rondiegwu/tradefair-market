import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { addPhaseTwoDepartmentsFormAction } from "@/app/actions/categories";
import { getSessionAdminId, getSessionVendorId } from "@/lib/auth/session";
import { getCategoryPath, listCategories } from "@/lib/dal/categories";

async function AdminCategoriesContent() {
  const vendorId = await getSessionVendorId();
  if (vendorId) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-12">
        <h1 className="text-3xl font-semibold">Catalog expansion unavailable</h1>
        <p>Only an admin can add catalog departments.</p>
      </main>
    );
  }

  const adminId = await getSessionAdminId();
  if (!adminId) {
    redirect("/sign-in");
  }

  await connection();
  const categories = listCategories();
  const hasPhaseTwo = categories.some((category) => category.name === "Fabrics");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <h1 className="text-3xl font-semibold">Catalog departments</h1>
      <p className="text-zinc-700">
        Phase 1 includes Cosmetics. Add Fabrics, Fashion, and Electronics when
        the catalog is ready to expand.
      </p>
      <ul className="flex flex-col gap-2">
        {categories.map((category) => (
          <li key={category.id}>
            <Link href={`/categories/${category.id}`} className="underline">
              {getCategoryPath(category.id).names.join(" / ")}
            </Link>
          </li>
        ))}
      </ul>
      {hasPhaseTwo ? (
        <p>Fabrics, Fashion, and Electronics are already in the catalog.</p>
      ) : (
        <form action={addPhaseTwoDepartmentsFormAction}>
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-4 py-2 font-medium text-white"
          >
            Add Fabrics, Fashion, and Electronics
          </button>
        </form>
      )}
    </main>
  );
}

export default function AdminCategoriesPage() {
  return (
    <Suspense fallback={<p className="px-4 py-12">Loading catalog...</p>}>
      <AdminCategoriesContent />
    </Suspense>
  );
}
