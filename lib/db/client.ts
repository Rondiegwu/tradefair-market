import "server-only";

import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { SCHEMA_SQL } from "@/lib/db/schema";
import { seedMarketplace } from "@/lib/db/seed";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "tradefair.sqlite");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

let db: Database.Database | undefined;

export function getUploadDir(): string {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  return UPLOAD_DIR;
}

export function getDb(): Database.Database {
  if (db) {
    return db;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  getUploadDir();

  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA_SQL);
  ensureListingCatalogColumns(db);
  seedMarketplace(db);
  return db;
}

function ensureListingCatalogColumns(database: Database.Database): void {
  const listingColumns = database
    .prepare("PRAGMA table_info(listings)")
    .all() as { name: string }[];
  const listingNames = new Set(listingColumns.map((column) => column.name));
  if (!listingNames.has("category_id")) {
    database.exec("ALTER TABLE listings ADD COLUMN category_id TEXT");
  }
  if (!listingNames.has("specifications")) {
    database.exec(
      "ALTER TABLE listings ADD COLUMN specifications TEXT NOT NULL DEFAULT '{}'",
    );
  }
  if (!listingNames.has("wholesale_price")) {
    database.exec("ALTER TABLE listings ADD COLUMN wholesale_price REAL");
  }
  if (!listingNames.has("wholesale_min_quantity")) {
    database.exec(
      "ALTER TABLE listings ADD COLUMN wholesale_min_quantity INTEGER",
    );
  }

  const shopColumns = database
    .prepare("PRAGMA table_info(shop_profiles)")
    .all() as { name: string }[];
  const shopNames = new Set(shopColumns.map((column) => column.name));
  if (!shopNames.has("whatsapp_number")) {
    database.exec("ALTER TABLE shop_profiles ADD COLUMN whatsapp_number TEXT");
  }

  const paymentColumns = database
    .prepare("PRAGMA table_info(payments)")
    .all() as { name: string }[];
  const paymentNames = new Set(paymentColumns.map((column) => column.name));
  if (paymentNames.size > 0 && !paymentNames.has("reference")) {
    database.exec("ALTER TABLE payments ADD COLUMN reference TEXT");
  }
  database.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_reference ON payments(reference)",
  );
}
