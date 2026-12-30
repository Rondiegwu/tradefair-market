import "server-only";

import { getDb } from "@/lib/db/client";
import { verifyPassword } from "@/lib/auth/password";
import type { PublicSeller, SellerRecord } from "@/lib/types";

type SellerRow = {
  id: string;
  display_name: string;
  email: string;
  password_hash: string;
};

function toRecord(row: SellerRow): SellerRecord {
  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email,
    passwordHash: row.password_hash,
  };
}

function toPublic(row: SellerRow): PublicSeller {
  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email,
  };
}

export function getSellerById(id: string): PublicSeller | null {
  const row = getDb()
    .prepare(
      "SELECT id, display_name, email, password_hash FROM sellers WHERE id = ?",
    )
    .get(id) as SellerRow | undefined;
  return row ? toPublic(row) : null;
}

export function authenticateSeller(
  email: string,
  password: string,
): PublicSeller | null {
  const row = getDb()
    .prepare(
      "SELECT id, display_name, email, password_hash FROM sellers WHERE email = ?",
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
