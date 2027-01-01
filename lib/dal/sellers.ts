import "server-only";

import { getDb } from "@/lib/db/client";
import { verifyPassword } from "@/lib/auth/password";
import type { PublicSeller, SellerRecord, Seller } from "@/lib/types";

type SellerRow = {
  id: string;
  display_name: string;
  email: string;
  password_hash: string;
  user_id: string | null;
  store_name: string | null;
  slug: string | null;
  payout_subaccount_code: string | null;
  status: string;
  created_at: string;
};

function toRecord(row: SellerRow): SellerRecord {
  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email,
    passwordHash: row.password_hash,
    userId: row.user_id,
    storeName: row.store_name,
    slug: row.slug,
    payoutSubaccountCode: row.payout_subaccount_code,
    status: row.status as SellerRecord["status"],
    createdAt: row.created_at,
  };
}

function toPublic(row: SellerRow): PublicSeller {
  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email,
  };
}

function toSeller(row: SellerRow): Seller {
  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email,
    storeName: row.store_name,
    slug: row.slug,
    status: row.status as Seller["status"],
    createdAt: row.created_at,
  };
}

export function getSellerById(id: string): PublicSeller | null {
  const row = getDb()
    .prepare(
      "SELECT id, display_name, email, password_hash, user_id, store_name, slug, payout_subaccount_code, status, created_at FROM sellers WHERE id = ?",
    )
    .get(id) as SellerRow | undefined;
  return row ? toPublic(row) : null;
}

export function getSellerByIdFull(id: string): Seller | null {
  const row = getDb()
    .prepare(
      "SELECT id, display_name, email, password_hash, user_id, store_name, slug, payout_subaccount_code, status, created_at FROM sellers WHERE id = ?",
    )
    .get(id) as SellerRow | undefined;
  return row ? toSeller(row) : null;
}

export function authenticateSeller(
  email: string,
  password: string,
): PublicSeller | null {
  const row = getDb()
    .prepare(
      "SELECT id, display_name, email, password_hash, user_id, store_name, slug, payout_subaccount_code, status, created_at FROM sellers WHERE email = ?",
    )
    .get(email.trim().toLowerCase()) as SellerRow | undefined;

  if (!row) {
    return null;
  }

  const record = toRecord(row);
  if (!verifyPassword(password, record.passwordHash)) {
    return null;
  }

  return toPublic(row);
}
