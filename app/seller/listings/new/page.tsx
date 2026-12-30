import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ListingForm } from "@/app/components/listing-form";
import { listCategories } from "@/lib/dal/categories";
import { getSessionSellerId } from "@/lib/auth/session";

async function NewListingContent() {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    redirect("/sign-in");
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <h1 className="text-3xl font-semibold">Create a listing</h1>
      <ListingForm categories={listCategories()} />
    </main>
  );
}

export default function NewListingPage() {
  return (
    <Suspense fallback={<p className="px-4 py-12">Loading form...</p>}>
      <NewListingContent />
    </Suspense>
  );
}
