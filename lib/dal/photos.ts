import "server-only";

import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { getDb, getUploadDir } from "@/lib/db/client";
import { getSessionSellerId } from "@/lib/auth/session";
import {
  ALLOWED_PHOTO_TYPES,
  detectPhotoType,
  MAX_PHOTO_BYTES,
} from "@/lib/validation";
import type { ListingPhotoRecord, PhotoContentType } from "@/lib/types";

type PhotoRow = {
  id: string;
  listing_id: string;
  storage_key: string;
  content_type: PhotoContentType;
  byte_size: number;
  alt_text: string;
  sort_order: number;
  created_at: string;
};

function toPhoto(row: PhotoRow): ListingPhotoRecord {
  return {
    id: row.id,
    listingId: row.listing_id,
    storageKey: row.storage_key,
    contentType: row.content_type,
    byteSize: row.byte_size,
    altText: row.alt_text,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  };
}

export function listPhotosForListing(listingId: string): ListingPhotoRecord[] {
  const rows = getDb()
    .prepare(
      `SELECT id, listing_id, storage_key, content_type, byte_size, alt_text, sort_order, created_at
       FROM listing_photos WHERE listing_id = ? ORDER BY sort_order ASC, created_at ASC`,
    )
    .all(listingId) as PhotoRow[];
  return rows.map(toPhoto);
}

export function getPhotoById(photoId: string): ListingPhotoRecord | null {
  const row = getDb()
    .prepare(
      `SELECT id, listing_id, storage_key, content_type, byte_size, alt_text, sort_order, created_at
       FROM listing_photos WHERE id = ?`,
    )
    .get(photoId) as PhotoRow | undefined;
  return row ? toPhoto(row) : null;
}

export function readPhotoBytes(photo: ListingPhotoRecord): Buffer {
  return fs.readFileSync(path.join(getUploadDir(), photo.storageKey));
}

export async function addPhotoToListing(input: {
  listingId: string;
  ownerId: string;
  file: File;
  altText: string;
}): Promise<{ photo?: ListingPhotoRecord; error?: string }> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return { error: "Sign in to add a photo." };
  }
  if (sellerId !== input.ownerId) {
    return { error: "You can only add photos to your own listing." };
  }

  if (input.file.size <= 0 || input.file.size > MAX_PHOTO_BYTES) {
    return { error: "Photos must be between 1 byte and 5 MB." };
  }

  const bytes = new Uint8Array(await input.file.arrayBuffer());
  const detected = detectPhotoType(bytes);
  if (
    !detected ||
    !ALLOWED_PHOTO_TYPES.includes(detected as PhotoContentType)
  ) {
    return { error: "Use a JPEG, PNG, or WebP photo." };
  }

  const photoId = randomUUID();
  const storageKey = photoId;
  fs.writeFileSync(path.join(getUploadDir(), storageKey), bytes);

  const now = new Date().toISOString();
  const sortOrder = listPhotosForListing(input.listingId).length;
  getDb()
    .prepare(
      `INSERT INTO listing_photos
        (id, listing_id, storage_key, content_type, byte_size, alt_text, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      photoId,
      input.listingId,
      storageKey,
      detected,
      input.file.size,
      input.altText,
      sortOrder,
      now,
    );

  const photo = getPhotoById(photoId);
  return photo ? { photo } : { error: "The photo could not be added." };
}
