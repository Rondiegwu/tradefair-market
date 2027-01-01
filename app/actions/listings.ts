"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSessionSellerId } from "@/lib/auth/session";
import {
  createListing,
  getListingById,
  publishListing,
  updateListing,
  validateDualPricing,
  type ListingInput,
} from "@/lib/dal/listings";
import { addPhotoToListing } from "@/lib/dal/photos";
import {
  parseAvailability,
  parseInteger,
  parsePrice,
  trimToNull,
} from "@/lib/validation";
import { nairaToKobo } from "@/lib/format/currency";
import { validateCartonPricing } from "@/lib/dal/listings";
import type { ActionState } from "@/lib/types";

function readSpecifications(formData: FormData): Record<string, string> {
  const specifications: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("spec_") || typeof value !== "string") {
      continue;
    }
    const trimmed = value.trim();
    if (trimmed.length > 0) {
      specifications[key.slice("spec_".length)] = trimmed;
    }
  }
  return specifications;
}

function readListingInput(
  formData: FormData,
): { input: ListingInput } | { error: string } {
  const priceRaw = trimToNull(formData.get("price"));
  const wholesalePriceRaw = trimToNull(formData.get("wholesalePrice"));
  const wholesaleMinRaw = trimToNull(formData.get("wholesaleMinQuantity"));
  const cartonPriceRaw = trimToNull(formData.get("cartonPrice"));
  const cartonQuantityRaw = trimToNull(formData.get("cartonQuantity"));
  const price = parsePrice(formData.get("price"));
  const wholesalePrice = parsePrice(formData.get("wholesalePrice"));
  const wholesaleMinQuantity = parseInteger(formData.get("wholesaleMinQuantity"));
  const cartonPrice = parsePrice(formData.get("cartonPrice"));
  const cartonQuantity = parseInteger(formData.get("cartonQuantity"));

  if (priceRaw !== null && price === null) {
    return { error: "Retail price must be a number greater than zero." };
  }
  if (wholesalePriceRaw !== null && wholesalePrice === null) {
    return { error: "Wholesale price must be a number greater than zero." };
  }
  if (wholesaleMinRaw !== null && wholesaleMinQuantity === null) {
    return {
      error: "Wholesale minimum quantity must be a whole number of at least 2.",
    };
  }
  if (cartonPriceRaw !== null && cartonPrice === null) {
    return { error: "Carton price must be a number greater than zero." };
  }
  if (cartonQuantityRaw !== null && cartonQuantity === null) {
    return {
      error: "Units per carton must be a whole number of at least 2.",
    };
  }

  const dualError = validateDualPricing(
    price,
    wholesalePrice,
    wholesaleMinQuantity,
  );
  if (dualError) {
    return { error: dualError };
  }

  return {
    input: {
      title: trimToNull(formData.get("title")),
      description: trimToNull(formData.get("description")),
      price,
      wholesalePrice,
      wholesaleMinQuantity,
      cartonPrice,
      cartonQuantity,
      availability: parseAvailability(formData.get("availability")),
      categoryId: trimToNull(formData.get("categoryId")),
      specifications: readSpecifications(formData),
    },
  };
}

function refreshListing(listingId: string, categoryId?: string | null): void {
  revalidatePath(`/listings/${listingId}`);
  revalidatePath("/seller/listings");
  revalidatePath(`/seller/listings/${listingId}/edit`);
  revalidatePath("/categories");
  revalidatePath("/categories/[categoryId]", "page");
  revalidatePath("/catalog");
  revalidatePath("/catalog/[categoryId]", "page");
  if (categoryId) {
    revalidatePath(`/categories/${categoryId}`);
    revalidatePath(`/catalog/${categoryId}`);
  }
}

async function maybeAddPhoto(
  listingId: string,
  ownerId: string,
  formData: FormData,
  title: string | null,
): Promise<string | undefined> {
  const photo = formData.get("photo");
  if (!(photo instanceof File) || photo.size === 0) {
    return undefined;
  }

  const result = await addPhotoToListing({
    listingId,
    ownerId,
    file: photo,
    altText: title ?? "Listing photo",
  });
  return result.error;
}

export async function saveListingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return { error: "Sign in to save a listing." };
  }

  const listingId = trimToNull(formData.get("listingId"));
  const intent = String(formData.get("intent") ?? "save");
  const parsed = readListingInput(formData);
  if ("error" in parsed) {
    return { error: parsed.error };
  }
  const input = parsed.input;

  if (listingId) {
    const existing = getListingById(listingId);
    if (!existing || existing.ownerId !== sellerId) {
      return { error: "You can only change prices on a listing you own." };
    }
    if (existing.status === "published") {
      const publishedPricingError = validateDualPricing(
        input.price,
        input.wholesalePrice,
        input.wholesaleMinQuantity,
        { requireComplete: true },
      );
      if (publishedPricingError) {
        return { error: publishedPricingError };
      }
      const publishedCartonError = validateCartonPricing(
        input.price,
        input.cartonPrice,
        input.cartonQuantity,
      );
      if (publishedCartonError) {
        return { error: publishedCartonError };
      }
    }
  }

  const saved = listingId
    ? await updateListing(listingId, input)
    : await createListing(input);

  if (!saved.listing) {
    return { error: saved.error ?? "The listing could not be saved." };
  }

  const photoError = await maybeAddPhoto(
    saved.listing.id,
    saved.listing.ownerId,
    formData,
    saved.listing.title,
  );
  if (photoError) {
    refreshListing(saved.listing.id, saved.listing.categoryId);
    redirect(
      `/seller/listings/${saved.listing.id}/edit?error=${encodeURIComponent(photoError)}`,
    );
  }

  if (intent === "publish") {
    const published = await publishListing(saved.listing.id);
    if (!published.listing) {
      refreshListing(saved.listing.id, saved.listing.categoryId);
      const details = published.fieldErrors
        ? Object.values(published.fieldErrors).join(" ")
        : "";
      const message = [published.error, details].filter(Boolean).join(" ");
      redirect(
        `/seller/listings/${saved.listing.id}/edit?error=${encodeURIComponent(message)}`,
      );
    }
    refreshListing(published.listing.id, published.listing.categoryId);
    redirect(`/listings/${published.listing.id}`);
  }

  refreshListing(saved.listing.id, saved.listing.categoryId);
  redirect(`/seller/listings/${saved.listing.id}/edit`);
}
