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
  const columns = database.prepare("PRAGMA table_info(listings)").all() as {
    name: string;
  }[];
  const names = new Set(columns.map((column) => column.name));
  if (!names.has("category_id")) {
    database.exec("ALTER TABLE listings ADD COLUMN category_id TEXT");
  }
  if (!names.has("specifications")) {
    database.exec(
      "ALTER TABLE listings ADD COLUMN specifications TEXT NOT NULL DEFAULT '{}'",
    );
  }
}
