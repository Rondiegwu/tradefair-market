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
  ensureProductColumns(db);
  ensureSellerColumns(db);
  ensureOrderColumns(db);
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
      "ALTER TABLE listings ADD COLUMN specifications TEXT NOT NULL DEFAULT '{}'"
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
  if (!listingNames.has("carton_price")) {
    database.exec("ALTER TABLE listings ADD COLUMN carton_price REAL");
  }
  if (!listingNames.has("carton_quantity")) {
    database.exec("ALTER TABLE listings ADD COLUMN carton_quantity INTEGER");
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

function ensureProductColumns(database: Database.Database): void {
  const productColumns = database
    .prepare("PRAGMA table_info(products)")
    .all() as { name: string }[];
  const productNames = new Set(productColumns.map((column) => column.name));

  if (!productNames.has("id")) {
    database.exec(`
      CREATE TABLE products (
        id TEXT PRIMARY KEY,
        seller_id TEXT NOT NULL,
        title TEXT NOT NULL,
        slug TEXT NOT NULL,
        sku TEXT NOT NULL UNIQUE,
        category TEXT NOT NULL,
        unit_price_kobo INTEGER NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'NGN',
        moq INTEGER NOT NULL DEFAULT 1,
        pack_size_label TEXT,
        stock_qty INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'draft',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (seller_id) REFERENCES sellers(id)
      )
    `);
    database.exec("CREATE INDEX IF NOT EXISTS idx_products_seller_status ON products(seller_id, status)");
    database.exec("CREATE INDEX IF NOT EXISTS idx_products_category_status ON products(category, status)");
    database.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_products_slug ON products(slug)");
    database.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_products_sku ON products(sku)");
    return;
  }

  if (!productNames.has("unit_price_kobo")) {
    database.exec("ALTER TABLE products ADD COLUMN unit_price_kobo INTEGER NOT NULL DEFAULT 0");
  }
  if (!productNames.has("currency")) {
    database.exec("ALTER TABLE products ADD COLUMN currency TEXT NOT NULL DEFAULT 'NGN'");
  }
  if (!productNames.has("moq")) {
    database.exec("ALTER TABLE products ADD COLUMN moq INTEGER NOT NULL DEFAULT 1");
  }
  if (!productNames.has("pack_size_label")) {
    database.exec("ALTER TABLE products ADD COLUMN pack_size_label TEXT");
  }
  if (!productNames.has("stock_qty")) {
    database.exec("ALTER TABLE products ADD COLUMN stock_qty INTEGER NOT NULL DEFAULT 0");
  }
  if (!productNames.has("status")) {
    database.exec("ALTER TABLE products ADD COLUMN status TEXT NOT NULL DEFAULT 'draft'");
  }
  if (!productNames.has("created_at")) {
    database.exec("ALTER TABLE products ADD COLUMN created_at TEXT NOT NULL");
  }
  if (!productNames.has("updated_at")) {
    database.exec("ALTER TABLE products ADD COLUMN updated_at TEXT NOT NULL");
  }

  database.exec("CREATE INDEX IF NOT EXISTS idx_products_seller_status ON products(seller_id, status)");
  database.exec("CREATE INDEX IF NOT EXISTS idx_products_category_status ON products(category, status)");
  database.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_products_slug ON products(slug)");
  database.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_products_sku ON products(sku)");
}

function ensureSellerColumns(database: Database.Database): void {
  const sellerColumns = database
    .prepare("PRAGMA table_info(sellers)")
    .all() as { name: string }[];
  const sellerNames = new Set(sellerColumns.map((column) => column.name));

  if (!sellerNames.has("user_id")) {
    database.exec("ALTER TABLE sellers ADD COLUMN user_id TEXT");
  }
  if (!sellerNames.has("store_name")) {
    database.exec("ALTER TABLE sellers ADD COLUMN store_name TEXT");
  }
  if (!sellerNames.has("slug")) {
    database.exec("ALTER TABLE sellers ADD COLUMN slug TEXT");
  }
  if (!sellerNames.has("payout_subaccount_code")) {
    database.exec("ALTER TABLE sellers ADD COLUMN payout_subaccount_code TEXT");
  }
  if (!sellerNames.has("status")) {
    database.exec("ALTER TABLE sellers ADD COLUMN status TEXT NOT NULL DEFAULT 'active'");
  }
  if (!sellerNames.has("created_at")) {
    database.exec("ALTER TABLE sellers ADD COLUMN created_at TEXT NOT NULL DEFAULT ''");
  }

  // Create unique indexes if they don't exist (for columns that should be unique)
  database.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_sellers_user_id ON sellers(user_id) WHERE user_id IS NOT NULL"
  );
  database.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_sellers_slug ON sellers(slug) WHERE slug IS NOT NULL"
  );
}

function ensureOrderColumns(database: Database.Database): void {
  const orderColumns = database
    .prepare("PRAGMA table_info(orders)")
    .all() as { name: string }[];
  const orderNames = new Set(orderColumns.map((column) => column.name));

  if (!orderNames.has("currency")) {
    database.exec("ALTER TABLE orders ADD COLUMN currency TEXT NOT NULL DEFAULT 'NGN'");
  }
  if (!orderNames.has("idempotency_key")) {
    database.exec("ALTER TABLE orders ADD COLUMN idempotency_key TEXT");
  }
  if (!orderNames.has("paystack_reference")) {
    database.exec("ALTER TABLE orders ADD COLUMN paystack_reference TEXT");
  }
  if (!orderNames.has("authorization_url")) {
    database.exec("ALTER TABLE orders ADD COLUMN authorization_url TEXT");
  }
  if (!orderNames.has("access_code")) {
    database.exec("ALTER TABLE orders ADD COLUMN access_code TEXT");
  }
  if (!orderNames.has("stock_released_at")) {
    database.exec("ALTER TABLE orders ADD COLUMN stock_released_at TEXT");
  }

  // Create unique indexes (will be no-op if already exist)
  database.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency_key ON orders(idempotency_key) WHERE idempotency_key IS NOT NULL"
  );
  database.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_paystack_reference ON orders(paystack_reference) WHERE paystack_reference IS NOT NULL"
  );

  // Create stock_movements table if it doesn't exist
  database.exec(`
    CREATE TABLE IF NOT EXISTS stock_movements (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      movement_type TEXT NOT NULL CHECK (movement_type IN ('reserve', 'release')),
      quantity INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);
  database.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_stock_movements_order_type ON stock_movements(order_id, movement_type) WHERE movement_type = 'release'"
  );
}
