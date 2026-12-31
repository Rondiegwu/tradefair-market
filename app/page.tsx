import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Tradefair Market</h1>
      <p className="max-w-xl text-lg text-zinc-700">
        Sellers can list goods, keep drafts private, and publish offers for
        buyers to view.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href="/sign-in"
          className="rounded-md bg-zinc-900 px-4 py-2 text-center font-medium text-white"
        >
          Seller sign in
        </Link>
        <Link
          href="/categories"
          className="rounded-md border border-zinc-400 px-4 py-2 text-center font-medium"
        >
          Browse categories
        </Link>
        <Link
          href="/catalog"
          className="rounded-md border border-zinc-400 px-4 py-2 text-center font-medium"
        >
          Browse catalog
        </Link>
        <Link
          href="/seller/listings/new"
          className="rounded-md border border-zinc-400 px-4 py-2 text-center font-medium"
        >
          Create a listing
        </Link>
      </div>
    </main>
  );
}
