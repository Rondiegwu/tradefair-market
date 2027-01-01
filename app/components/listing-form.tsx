"use client";

import { useMemo, useState } from "react";
import { useActionState } from "react";
import { saveListingAction } from "@/app/actions/listings";
import type {
  ActionState,
  CategoryRecord,
  ListingWithDetails,
} from "@/lib/types";

const initialState: ActionState = {};

type ListingFormProps = {
  listing?: ListingWithDetails;
  categories: CategoryRecord[];
};

function categoryLabel(
  category: CategoryRecord,
  categories: CategoryRecord[],
): string {
  const names: string[] = [];
  const seen = new Set<string>();
  let current: CategoryRecord | undefined = category;
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    names.unshift(current.name);
    current = categories.find((item) => item.id === current?.parentId);
  }
  return names.join(" / ");
}

export function ListingForm({ listing, categories }: ListingFormProps) {
  const [state, formAction, pending] = useActionState(
    saveListingAction,
    initialState,
  );
  const [categoryId, setCategoryId] = useState(listing?.categoryId ?? "");
  const selected = useMemo(
    () => categories.find((category) => category.id === categoryId) ?? null,
    [categories, categoryId],
  );

  return (
    <form action={formAction} className="flex w-full max-w-xl flex-col gap-4">
      {listing ? <input type="hidden" name="listingId" value={listing.id} /> : null}
      <div className="flex flex-col gap-1">
        <label htmlFor="title" className="text-sm font-medium">
          Title
        </label>
        <input
          id="title"
          name="title"
          defaultValue={listing?.title ?? ""}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black"
        />
        {state.fieldErrors?.title ? (
          <p className="text-sm text-red-700">{state.fieldErrors.title}</p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="description" className="text-sm font-medium">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={5}
          defaultValue={listing?.description ?? ""}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black"
        />
        {state.fieldErrors?.description ? (
          <p className="text-sm text-red-700">{state.fieldErrors.description}</p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="price" className="text-sm font-medium">
          Retail Price (₦)
        </label>
        <input
          id="price"
          name="price"
          type="number"
          min="1"
          step="1"
          defaultValue={listing?.price ?? ""}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black"
          placeholder="e.g., 5000"
        />
        {state.fieldErrors?.price ? (
          <p className="text-sm text-red-700">{state.fieldErrors.price}</p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="wholesalePrice" className="text-sm font-medium">
          Wholesale Price (₦)
        </label>
        <input
          id="wholesalePrice"
          name="wholesalePrice"
          type="number"
          min="1"
          step="1"
          defaultValue={listing?.wholesalePrice ?? ""}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black"
          placeholder="e.g., 4500"
        />
        {state.fieldErrors?.wholesalePrice ? (
          <p className="text-sm text-red-700">{state.fieldErrors.wholesalePrice}</p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="wholesaleMinQuantity" className="text-sm font-medium">
          Wholesale Minimum Quantity
        </label>
        <input
          id="wholesaleMinQuantity"
          name="wholesaleMinQuantity"
          type="number"
          min="2"
          step="1"
          defaultValue={listing?.wholesaleMinQuantity ?? ""}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black"
        />
        {state.fieldErrors?.wholesaleMinQuantity ? (
          <p className="text-sm text-red-700">
            {state.fieldErrors.wholesaleMinQuantity}
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="cartonPrice" className="text-sm font-medium">
          Carton Price (₦)
        </label>
        <input
          id="cartonPrice"
          name="cartonPrice"
          type="number"
          min="1"
          step="1"
          defaultValue={listing?.cartonPrice ?? ""}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black"
          placeholder="e.g., 50000"
        />
        {state.fieldErrors?.cartonPrice ? (
          <p className="text-sm text-red-700">{state.fieldErrors.cartonPrice}</p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="cartonQuantity" className="text-sm font-medium">
          Units per Carton
        </label>
        <input
          id="cartonQuantity"
          name="cartonQuantity"
          type="number"
          min="2"
          step="1"
          defaultValue={listing?.cartonQuantity ?? ""}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black"
        />
        {state.fieldErrors?.cartonQuantity ? (
          <p className="text-sm text-red-700">
            {state.fieldErrors.cartonQuantity}
          </p>
        ) : null}
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Availability</legend>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="availability"
            value="available"
            defaultChecked={listing?.availability === "available"}
          />
          Available
        </label>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="availability"
            value="unavailable"
            defaultChecked={listing?.availability === "unavailable"}
          />
          Unavailable
        </label>
        {state.fieldErrors?.availability ? (
          <p className="text-sm text-red-700">{state.fieldErrors.availability}</p>
        ) : null}
      </fieldset>
      <div className="flex flex-col gap-1">
        <label htmlFor="categoryId" className="text-sm font-medium">
          Category
        </label>
        <select
          id="categoryId"
          name="categoryId"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black"
        >
          <option value="">Choose a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {categoryLabel(category, categories)}
            </option>
          ))}
        </select>
        {state.fieldErrors?.categoryId ? (
          <p className="text-sm text-red-700">{state.fieldErrors.categoryId}</p>
        ) : null}
      </div>
      {selected && selected.specificationDefinitions.length > 0 ? (
        <fieldset key={selected.id} className="flex flex-col gap-3">
          <legend className="text-sm font-medium">Specifications</legend>
          {selected.specificationDefinitions.map((definition) => (
            <div key={definition.key} className="flex flex-col gap-1">
              <label htmlFor={`spec_${definition.key}`} className="text-sm">
                {definition.label}
                {definition.required ? " (required to publish)" : ""}
              </label>
              <input
                id={`spec_${definition.key}`}
                name={`spec_${definition.key}`}
                defaultValue={
                  listing?.categoryId === selected.id
                    ? listing.specifications[definition.key] ?? ""
                    : ""
                }
                className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black"
              />
              {state.fieldErrors?.[`spec_${definition.key}`] ? (
                <p className="text-sm text-red-700">
                  {state.fieldErrors[`spec_${definition.key}`]}
                </p>
              ) : null}
            </div>
          ))}
        </fieldset>
      ) : null}
      <div className="flex flex-col gap-1">
        <label htmlFor="photo" className="text-sm font-medium">
          Photo
        </label>
        <input
          id="photo"
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="text-sm"
        />
        {listing?.photos.length ? (
            <div className="space-y-2 pt-1">
              <p className="text-sm text-zinc-600">
                {listing.photos.length} photo{listing.photos.length === 1 ? "" : "s"}{" "}
                already saved.
              </p>
              <div className="flex flex-wrap gap-2">
                {listing.photos.map((photo) => (
                  <img
                    key={photo.id}
                    src={`/listing-photos/${photo.id}`}
                    alt={photo.altText || "Saved listing photo"}
                    className="h-20 w-20 rounded-md border border-zinc-200 object-cover"
                  />
                ))}
              </div>
            </div>
          ) : null}
        {state.fieldErrors?.photo ? (
          <p className="text-sm text-red-700">{state.fieldErrors.photo}</p>
        ) : null}
      </div>
      {state.error ? (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          name="intent"
          value="save"
          disabled={pending}
          className="rounded-md border border-zinc-400 px-4 py-2 font-medium disabled:opacity-60"
        >
          {listing?.status === "published" ? "Save changes" : "Save draft"}
        </button>
        <button
          type="submit"
          name="intent"
          value="publish"
          disabled={pending}
          className="rounded-md bg-zinc-900 px-4 py-2 font-medium text-white disabled:opacity-60"
        >
          Publish listing
        </button>
      </div>
    </form>
  );
}
