import "server-only";

import { getDb } from "@/lib/db/client";
import { verifyPassword } from "@/lib/auth/password";
import type { AdminRecord, PublicAdmin } from "@/lib/types";

type AdminRow = {
  id: string;
  display_name: string;
  email: string;
  password_hash: string;
};

function toRecord(row: AdminRow): AdminRecord {
  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email,
    passwordHash: row.password_hash,
  };
}

function toPublic(row: AdminRow): PublicAdmin {
  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email,
  };
}

export function getAdminById(id: string): PublicAdmin | null {
  const row = getDb()
    .prepare(
      "SELECT id, display_name, email, password_hash FROM admins WHERE id = ?",
    )
    .get(id) as AdminRow | undefined;
  return row ? toPublic(row) : null;
}

export function authenticateAdmin(
  email: string,
  password: string,
): PublicAdmin | null {
  const row = getDb()
    .prepare(
      "SELECT id, display_name, email, password_hash FROM admins WHERE email = ?",
    )
    .get(email.trim().toLowerCase()) as AdminRow | undefined;

  if (!row) {
    return null;
  }

  const record = toRecord(row);
  if (!verifyPassword(password, record.passwordHash)) {
    return null;
  }

  return toPublic(row);
}
