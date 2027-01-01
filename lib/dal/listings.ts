import "server-only";

import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db/client";
import { getSellerById } from "@/lib/dal/sellers";
import { listPhotosForListing } from "@/lib/dal/photos";
import {
  getCategoryById,
  getCategoryDescendantIds,
  getCategoryPath,
} from "@/lib/dal/categories";
import { getShopByVendorId } from "@/lib/dal/shops";
import { getSessionSellerId } from "@/lib/auth/session";
import { MARKETPLACE_CURRENCY } from "@/lib/validation";
import type {
  Availability,
  ListingRecord,
  ListingStatus,
  ListingWithDetails,
  PriceTier,
  SpecificationDefinition,
} from "@/lib/types";

type ListingRow = {
  id: string;
  owner_id: string;
  title: string | null;
  description: string | null;
  price: number | null;
  wholesale_price: number | null;
  wholesale_min_quantity: number | null;
  carton_price: number | null;
  carton_quantity: number | null;
  currency: "NGN";
  availability: Availability | null;
  status: ListingStatus;
  category_id: string | null;
  specifications: string;
  created_at: string;
  updated_at: string;
};

export type ListingInput = {
  title: string | null;
  description: string | null;
  price: number | null;
  wholesalePrice: number | null;
  wholesaleMinQuantity: number | null;
  cartonPrice: number | null;
  cartonQuantity: number | null;
  availability: Availability | null;
  categoryId?: string | null;
  specifications?: Record<string, string>;
};

const LISTING_COLUMNS = `
  id, owner_id, title, description, price, wholesale_price, wholesale_min_quantity,
  carton_price, carton_quantity,
  currency, availability, status,
  category_id, specifications, created_at, updated_at
`;

function parseSpecifications(value: string | null): Record<string, string> {
  if (!value) {
    return {};
  }
  try {
    const parsed = JSON.parse(value) as unknown;
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    const specs: Record<string, string> = {};
    for (const [key, item] of Object.entries(parsed)) {
      if (typeof item === "string" && item.trim().length > 0) {
        specs[key] = item.trim();
      }
    }
    return specs;
  } catch {
    return {};
  }
}

function keepKnownSpecifications(
  definitions: SpecificationDefinition[],
  values: Record<string, string>,
): Record<string, string> {
  const allowed = new Set(definitions.map((definition) => definition.key));
  const next: Record<string, string> = {};
  for (const [key, value] of Object.entries(values)) {
    const trimmed = value.trim();
    if (allowed.has(key) && trimmed.length > 0) {
      next[key] = trimmed;
    }
  }
  return next;
}

function toListing(row: ListingRow): ListingRecord {
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    description: row.description,
    price: row.price,
    wholesalePrice: row.wholesale_price,
    wholesaleMinQuantity: row.wholesale_min_quantity,
    cartonPrice: row.carton_price,
    cartonQuantity: row.carton_quantity,
    currency: row.currency,
    availability: row.availability,
    status: row.status,
    categoryId: row.category_id,
    specifications: parseSpecifications(row.specifications),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function withDetails(listing: ListingRecord): ListingWithDetails | null {
  const owner = getSellerById(listing.ownerId);
  if (!owner) {
    return null;
  }
  const category = listing.categoryId
    ? getCategoryById(listing.categoryId)
    : null;
  const shop = getShopByVendorId(listing.ownerId);
  return {
    ...listing,
    owner,
    photos: listPhotosForListing(listing.id),
    categoryPath: listing.categoryId
      ? getCategoryPath(listing.categoryId)
      : { names: [] },
    specificationDefinitions: category?.specificationDefinitions ?? [],
    shop: shop ?? null,
  };
}

export function getListingById(listingId: string): ListingRecord | null {
  const row = getDb()
    .prepare(
      `SELECT ${LISTING_COLUMNS} FROM listings WHERE id = ?`,
    )
    .get(listingId) as ListingRow | undefined;
  return row ? toListing(row) : null;
}

export async function getVisibleListing(
  listingId: string,
): Promise<ListingWithDetails | null> {
  const listing = getListingById(listingId);
  if (!listing) {
    return null;
  }

  const sellerId = await getSessionSellerId();
  if (listing.status === "draft" && listing.ownerId !== sellerId) {
    return null;
  }

  return withDetails(listing);
}

export async function getOwnedListing(
  listingId: string,
): Promise<ListingWithDetails | null> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return null;
  }
  const listing = getListingById(listingId);
  if (!listing || listing.ownerId !== sellerId) {
    return null;
  }
  return withDetails(listing);
}

export async function listSellerListings(): Promise<ListingWithDetails[]> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return [];
  }

  const rows = getDb()
    .prepare(
      `SELECT ${LISTING_COLUMNS} FROM listings WHERE owner_id = ? ORDER BY updated_at DESC`,
    )
    .all(sellerId) as ListingRow[];

  return rows
    .map(toListing)
    .map(withDetails)
    .filter((listing): listing is ListingWithDetails => listing !== null);
}

export function validateDualPricing(
  price: number | null,
  wholesalePrice: number | null,
  wholesaleMinQuantity: number | null,
  options: { requireComplete?: boolean } = {},
): string | null {
  const requireComplete = options.requireComplete === true;
  const hasWholesalePrice = wholesalePrice !== null;
  const hasWholesaleMin = wholesaleMinQuantity !== null;

  if (price !== null && price <= 0) {
    return "Price must be greater than zero.";
  }

  if (requireComplete) {
    if (price === null) {
      return "Retail price must be greater than zero.";
    }
    if (!hasWholesalePrice) {
      return "Wholesale price is required.";
    }
    if (!hasWholesaleMin) {
      return "Wholesale minimum quantity is required.";
    }
  }

  if (hasWholesalePrice || hasWholesaleMin) {
    if (price === null || price <= 0) {
      return "Retail price must be greater than zero when wholesale pricing is set.";
    }
    if (wholesalePrice === null || wholesalePrice <= 0) {
      return "Wholesale price must be greater than zero.";
    }
    if (wholesalePrice >= price) {
      return "Wholesale price must be lower than the retail price.";
    }
    if (
      wholesaleMinQuantity === null ||
      !Number.isInteger(wholesaleMinQuantity) ||
      wholesaleMinQuantity < 2
    ) {
      return "Wholesale minimum quantity must be a whole number of at least 2.";
    }
  }
  return null;
}

export function validateCartonPricing(
  price: number | null,
  cartonPrice: number | null,
  cartonQuantity: number | null,
): string | null {
  if (cartonPrice !== null || cartonQuantity !== null) {
    if (price === null || price <= 0) {
      return "Retail price must be greater than zero when carton pricing is set.";
    }
    if (cartonPrice === null || cartonPrice <= 0) {
      return "Carton price must be greater than zero.";
    }
    if (cartonQuantity === null || !Number.isInteger(cartonQuantity) || cartonQuantity < 2) {
      return "Units per carton must be a whole number of at least 2.";
    }
    // Carton price per unit should be less than or equal to retail price
    const cartonUnitPrice = cartonPrice / cartonQuantity;
    if (cartonUnitPrice > price) {
      return "Carton price per unit must be less than or equal to the retail price.";
    }
  }
  return null;
}

export function getPublishErrors(listing: ListingWithDetails): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!listing.title) {
    errors.title = "Add a title before publishing.";
  }
  if (!listing.description) {
    errors.description = "Add a description before publishing.";
  }
  if (listing.price === null || listing.price <= 0) {
    errors.price = "Price must be greater than zero.";
  }
  if (listing.wholesalePrice === null) {
    errors.wholesalePrice = "Add a wholesale price before publishing.";
  }
  if (listing.wholesaleMinQuantity === null) {
    errors.wholesaleMinQuantity =
      "Add a wholesale minimum quantity before publishing.";
  }
  const dualError = validateDualPricing(
    listing.price,
    listing.wholesalePrice,
    listing.wholesaleMinQuantity,
    { requireComplete: true },
  );
  if (dualError) {
    if (
      listing.price === null ||
      listing.price <= 0 ||
      dualError.startsWith("Retail price") ||
      dualError.startsWith("Price must")
    ) {
      errors.price = dualError;
    } else if (
      listing.wholesalePrice === null ||
      listing.wholesalePrice <= 0 ||
      (listing.price !== null && listing.wholesalePrice >= listing.price) ||
      dualError.startsWith("Wholesale price")
    ) {
      errors.wholesalePrice = dualError;
    } else {
      errors.wholesaleMinQuantity = dualError;
    }
  }
  // Carton pricing is optional, but if set, validate it
  const cartonError = validateCartonPricing(
    listing.price,
    listing.cartonPrice,
    listing.cartonQuantity,
  );
  if (cartonError) {
    if (cartonError.includes("Carton price")) {
      errors.cartonPrice = cartonError;
    } else {
      errors.cartonQuantity = cartonError;
    }
  }
  if (!listing.availability) {
    errors.availability = "Choose whether the goods are available.";
  }
  if (listing.photos.length < 1) {
    errors.photo = "Add at least one photo before publishing.";
  }
  if (!listing.categoryId) {
    errors.categoryId = "Choose a category before publishing.";
  }
  for (const definition of listing.specificationDefinitions) {
    if (definition.required && !listing.specifications[definition.key]) {
      errors[`spec_${definition.key}`] = `Enter ${definition.label}.`;
    }
  }
  return errors;
}

export function listPublishedListingsForCategory(
  categoryId: string,
): ListingWithDetails[] {
  const rows = getDb()
    .prepare(
      `SELECT ${LISTING_COLUMNS}
       FROM listings
       WHERE category_id = ? AND status = 'published'
       ORDER BY updated_at DESC`,
    )
    .all(categoryId) as ListingRow[];
  return rows
    .map(toListing)
    .map(withDetails)
    .filter((listing): listing is ListingWithDetails => listing !== null);
}

export function listActiveListings(): ListingWithDetails[] {
  const rows = getDb()
    .prepare(
      `SELECT ${LISTING_COLUMNS}
       FROM listings
       WHERE status = 'published' AND availability = 'available'
       ORDER BY updated_at DESC`,
    )
    .all() as ListingRow[];
  return rows
    .map(toListing)
    .map(withDetails)
    .filter((listing): listing is ListingWithDetails => listing !== null);
}

export function listActiveListingsForCategory(
  categoryId: string,
): ListingWithDetails[] {
  const categoryIds = getCategoryDescendantIds(categoryId);
  if (categoryIds.length === 0) {
    return [];
  }
  const placeholders = categoryIds.map(() => "?").join(", ");
  const rows = getDb()
    .prepare(
      `SELECT ${LISTING_COLUMNS}
       FROM listings
       WHERE status = 'published' AND availability = 'available' AND category_id IN (${placeholders})
       ORDER BY updated_at DESC`,
    )
    .all(...categoryIds) as ListingRow[];
  return rows
    .map(toListing)
    .map(withDetails)
    .filter((listing): listing is ListingWithDetails => listing !== null);
}

function resolveCatalog(
  categoryId: string | null | undefined,
  specifications: Record<string, string> | undefined,
  previousCategoryId: string | null,
  previousSpecifications: Record<string, string>,
): { categoryId: string | null; specifications: Record<string, string>; error?: string } {
  if (categoryId === undefined) {
    return {
      categoryId: previousCategoryId,
      specifications: previousSpecifications,
    };
  }
  if (!categoryId) {
    return { categoryId: null, specifications: {} };
  }
  const category = getCategoryById(categoryId);
  if (!category) {
    return {
      categoryId: previousCategoryId,
      specifications: previousSpecifications,
      error: "Choose an existing category.",
    };
  }
  return {
    categoryId,
    specifications: keepKnownSpecifications(
      category.specificationDefinitions,
      specifications ?? previousSpecifications,
    ),
  };
}

export async function createListing(
  input: ListingInput,
): Promise<{ listing?: ListingWithDetails; error?: string }> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return { error: "Sign in to create a listing." };
  }
  if (input.price !== null && input.price <= 0) {
    return { error: "Price must be greater than zero." };
  }
  const dualError = validateDualPricing(
    input.price,
    input.wholesalePrice,
    input.wholesaleMinQuantity,
  );
  if (dualError) {
    return { error: dualError };
  }
  const cartonError = validateCartonPricing(
    input.price,
    input.cartonPrice,
    input.cartonQuantity,
  );
  if (cartonError) {
    return { error: cartonError };
  }
  const catalog = resolveCatalog(input.categoryId, input.specifications, null, {});
  if (catalog.error) {
    return { error: catalog.error };
  }

  const now = new Date().toISOString();
  const id = randomUUID();
  getDb()
    .prepare(
      `INSERT INTO listings
        (id, owner_id, title, description, price, wholesale_price, wholesale_min_quantity, carton_price, carton_quantity, currency, availability, status, category_id, specifications, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?)`,
    )
    .run(
      id,
      sellerId,
      input.title,
      input.description,
      input.price,
      input.wholesalePrice,
      input.wholesaleMinQuantity,
      input.cartonPrice,
      input.cartonQuantity,
      MARKETPLACE_CURRENCY,
      input.availability,
      catalog.categoryId,
      JSON.stringify(catalog.specifications),
      now,
      now,
    );

  const listing = await getOwnedListing(id);
  return listing ? { listing } : { error: "The listing could not be saved." };
}

export async function updateListing(
  listingId: string,
  input: ListingInput,
): Promise<{ listing?: ListingWithDetails; error?: string }> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return { error: "Sign in to edit a listing." };
  }

  const existing = getListingById(listingId);
  if (!existing || existing.ownerId !== sellerId) {
    return { error: "You can only edit your own listing." };
  }
  if (input.price !== null && input.price <= 0) {
    return { error: "Price must be greater than zero." };
  }
  const dualError = validateDualPricing(
    input.price,
    input.wholesalePrice,
    input.wholesaleMinQuantity,
    { requireComplete: existing.status === "published" },
  );
  if (dualError) {
    return { error: dualError };
  }
  const cartonError = validateCartonPricing(
    input.price,
    input.cartonPrice,
    input.cartonQuantity,
  );
  if (cartonError) {
    return { error: cartonError };
  }

  const catalog = resolveCatalog(
    input.categoryId,
    input.specifications,
    existing.categoryId,
    existing.specifications,
  );
  if (catalog.error) {
    return { error: catalog.error };
  }

  const now = new Date().toISOString();
  getDb()
    .prepare(
      `UPDATE listings
       SET title = ?, description = ?, price = ?, wholesale_price = ?, wholesale_min_quantity = ?,
           carton_price = ?, carton_quantity = ?, availability = ?, currency = ?, category_id = ?, specifications = ?, updated_at = ?
       WHERE id = ? AND owner_id = ?`,
    )
    .run(
      input.title,
      input.description,
      input.price,
      input.wholesalePrice,
      input.wholesaleMinQuantity,
      input.cartonPrice,
      input.cartonQuantity,
      input.availability,
      MARKETPLACE_CURRENCY,
      catalog.categoryId,
      JSON.stringify(catalog.specifications),
      now,
      listingId,
      sellerId,
    );

  const listing = await getOwnedListing(listingId);
  return listing ? { listing } : { error: "The listing could not be saved." };
}

export async function publishListing(
  listingId: string,
): Promise<{ listing?: ListingWithDetails; error?: string; fieldErrors?: Record<string, string> }> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return { error: "Sign in to publish a listing." };
  }

  const listing = await getOwnedListing(listingId);
  if (!listing) {
    return { error: "You can only publish your own listing." };
  }

  const fieldErrors = getPublishErrors(listing);
  if (Object.keys(fieldErrors).length > 0) {
    return {
      error: "Complete the required details before publishing.",
      fieldErrors,
    };
  }

  const now = new Date().toISOString();
  getDb()
    .prepare(
      `UPDATE listings SET status = 'published', currency = ?, updated_at = ? WHERE id = ? AND owner_id = ?`,
    )
    .run(MARKETPLACE_CURRENCY, now, listingId, sellerId);

  const published = await getOwnedListing(listingId);
  return published
    ? { listing: published }
    : { error: "The listing could not be published." };
}
