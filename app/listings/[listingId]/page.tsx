import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getVisibleListing } from "@/lib/dal/listings";
import { ListingActions } from "./ListingActions";
import { formatNgn } from "@/lib/format/currency";

async function ListingContent({
  params,
}: {
  params: Promise<{ listingId: string }>;
}) {
  const { listingId } = await params;
  const listing = await getVisibleListing(listingId);
  if (!listing) {
    notFound();
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <p className="text-sm text-zinc-600">Sold by {listing.owner.displayName}</p>
      <h1 className="text-3xl font-semibold">
        {listing.title ?? "Untitled draft"}
      </h1>
      {listing.status === "draft" ? (
        <p className="text-sm font-medium">Draft — only you can see this listing.</p>
      ) : null}
      <section
        aria-labelledby="listing-pricing-heading"
        className="flex flex-col gap-3 rounded-md border border-zinc-200 bg-zinc-50 p-4"
      >
        <h2 id="listing-pricing-heading" className="text-lg font-medium">
          Pricing
        </h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-medium text-zinc-600">Retail price</dt>
            <dd className="text-xl font-semibold">
              {listing.price !== null
                ? formatNgn(listing.price)
                : "Price not set"}
            </dd>
          </div>
          {listing.wholesalePrice !== null &&
          listing.wholesaleMinQuantity !== null ? (
            <>
              <div>
                <dt className="text-sm font-medium text-zinc-600">
                  Wholesale price
                </dt>
                <dd className="text-xl font-semibold">
                  {formatNgn(listing.wholesalePrice)}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-zinc-600">
                  Wholesale minimum quantity
                </dt>
                <dd className="text-lg">
                  {listing.wholesaleMinQuantity} units
                </dd>
              </div>
            </>
          ) : null}
          {listing.cartonPrice !== null &&
          listing.cartonQuantity !== null ? (
            <>
              <div>
                <dt className="text-sm font-medium text-zinc-600">
                  Carton price
                </dt>
                <dd className="text-xl font-semibold">
                  {formatNgn(listing.cartonPrice)}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-zinc-600">
                  Units per carton
                </dt>
                <dd className="text-lg">
                  {listing.cartonQuantity} units
                </dd>
              </div>
            </>
          ) : null}
        </dl>
        {listing.wholesalePrice !== null &&
        listing.wholesaleMinQuantity !== null ? (
          <p className="text-sm text-zinc-600">
            Retail price applies below {listing.wholesaleMinQuantity} units.
            Wholesale price applies from {listing.wholesaleMinQuantity} units.
          </p>
        ) : (
          <p className="text-sm text-zinc-600">
            Wholesale pricing is not set. The retail price applies to every
            quantity.
          </p>
        )}
        {listing.cartonPrice !== null &&
        listing.cartonQuantity !== null ? (
          <p className="text-sm text-zinc-600">
            Carton price applies for multiples of {listing.cartonQuantity} units
            (e.g., {listing.cartonQuantity}, {listing.cartonQuantity * 2}, {listing.cartonQuantity * 3}...).
            Unit price in carton: {formatNgn(listing.cartonPrice / listing.cartonQuantity)}.
          </p>
        ) : null}
      </section>
      <p>
        {listing.availability === "unavailable"
          ? "Currently unavailable"
          : listing.availability === "available"
            ? "Available"
            : "Availability not set"}
      </p>
      <p className="whitespace-pre-wrap text-zinc-800">
        {listing.description ?? "No description yet."}
      </p>
      {listing.categoryPath.names.length > 0 ? (
        <p>
          <span className="text-sm font-medium text-zinc-600">Category: </span>
          {listing.categoryPath.names.join(" / ")}
        </p>
      ) : null}
      {listing.specificationDefinitions.length > 0 ? (
        <dl className="grid gap-3 sm:grid-cols-2">
          {listing.specificationDefinitions.map((definition) => {
            const value = listing.specifications[definition.key];
            if (!value) {
              return null;
            }
            return (
              <div key={definition.key}>
                <dt className="text-sm font-medium text-zinc-600">
                  {definition.label}
                </dt>
                <dd>{value}</dd>
              </div>
            );
          })}
        </dl>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {listing.photos.map((photo) => (
          // Listing photos are served from an authorized route, not next/image remote config.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={photo.id}
            src={`/listing-photos/${photo.id}`}
            alt={photo.altText}
            className="h-auto w-full rounded-md border border-zinc-200"
          />
        ))}
      </div>

      {/* Order Actions */}
      {listing.status !== "draft" && listing.availability !== "unavailable" && (
        <section aria-labelledby="order-actions-heading" className="flex flex-col gap-3 pt-4 border-t border-zinc-200">
          <h2 id="order-actions-heading" className="text-lg font-medium">Place an order</h2>
          <ListingActions listing={listing} />
        </section>
      )}
    </main>
  );
}

export default function ListingPage({
  params,
}: {
  params: Promise<{ listingId: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-4 py-12">Loading listing...</p>}>
      <ListingContent params={params} />
    </Suspense>
  );
}
