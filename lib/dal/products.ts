import "server-only";

import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db/client";
import { getSellerByIdFull } from "@/lib/dal/sellers";
import { getSessionSellerId } from "@/lib/auth/session";
import {
  validateProductInput,
  validateOrderQuantity,
  buildStockDeductionSQL,
} from "@/lib/validation";
import type {
  ProductInput,
  ProductRecord,
  ProductStatus,
  ProductWithSeller,
} from "@/lib/types";

import Database from "better-sqlite3";

type ProductRow = {
  id: string;
  seller_id: string;
  title: string;
  slug: string;
  sku: string;
  category: string;
  unit_price_kobo: number;
  currency: string;
  moq: number;
  pack_size_label: string | null;
  stock_qty: number;
  status: string;
  created_at: string;
  updated_at: string;
};

const PRODUCT_COLUMNS = `
  id, seller_id, title, slug, sku, category, unit_price_kobo, currency,
  moq, pack_size_label, stock_qty, status, created_at, updated_at
`;

function toProduct(row: ProductRow): ProductRecord {
  return {
    id: row.id,
    sellerId: row.seller_id,
    title: row.title,
    slug: row.slug,
    sku: row.sku,
    category: row.category,
    unitPriceKobo: row.unit_price_kobo,
    currency: row.currency,
    moq: row.moq,
    packSizeLabel: row.pack_size_label,
    stockQty: row.stock_qty,
    status: row.status as ProductStatus,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function withSeller(product: ProductRecord): ProductWithSeller | null {
  const seller = getSellerByIdFull(product.sellerId);
  if (!seller) {
    return null;
  }
  return { ...product, seller };
}

export function getProductById(productId: string): ProductRecord | null {
  const row = getDb()
    .prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`)
    .get(productId) as ProductRow | undefined;
  return row ? toProduct(row) : null;
}

export function getProductBySlug(slug: string): ProductRecord | null {
  const row = getDb()
    .prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE slug = ?`)
    .get(slug) as ProductRow | undefined;
  return row ? toProduct(row) : null;
}

export function getProductBySku(sku: string): ProductRecord | null {
  const row = getDb()
    .prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE sku = ?`)
    .get(sku) as ProductRow | undefined;
  return row ? toProduct(row) : null;
}

export function listSellerProducts(sellerId: string): ProductWithSeller[] {
  const rows = getDb()
    .prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE seller_id = ? ORDER BY updated_at DESC`)
    .all(sellerId) as ProductRow[];
  return rows.map(toProduct).map(withSeller).filter((p): p is ProductWithSeller => p !== null);
}

export function listActiveProducts(category?: string): ProductWithSeller[] {
  let sql = `SELECT ${PRODUCT_COLUMNS} FROM products WHERE status = 'active'`;
  const params: (string | number)[] = [];
  if (category) {
    sql += ` AND category = ?`;
    params.push(category);
  }
  sql += ` ORDER BY updated_at DESC`;
  const rows = getDb().prepare(sql).all(...params) as ProductRow[];
  return rows.map(toProduct).map(withSeller).filter((p): p is ProductWithSeller => p !== null);
}

export function listProductsByStatus(
  status: ProductStatus,
  category?: string
): ProductWithSeller[] {
  let sql = `SELECT ${PRODUCT_COLUMNS} FROM products WHERE status = ?`;
  const params: (string | number)[] = [status];
  if (category) {
    sql += ` AND category = ?`;
    params.push(category);
  }
  sql += ` ORDER BY updated_at DESC`;
  const rows = getDb().prepare(sql).all(...params) as ProductRow[];
  return rows.map(toProduct).map(withSeller).filter((p): p is ProductWithSeller => p !== null);
}

// Ownership/authorization check
export function assertProductOwner(
  db: Database.Database,
  productId: string,
  sellerId: string
): { product: ProductRecord } | { error: string; status: number } {
  const row = db
    .prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`)
    .get(productId) as ProductRow | undefined;

  if (!row) {
    return { error: "Product not found", status: 404 };
  }

  const product = toProduct(row);
  if (product.sellerId !== sellerId) {
    // Don't leak existence - return 404 for unauthorized access
    return { error: "Product not found", status: 404 };
  }

  return { product };
}

// Seller-scoped product operations
export async function createProduct(
  input: ProductInput
): Promise<{ product?: ProductWithSeller; error?: string; fieldErrors?: Record<string, string> }> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return { error: "Sign in to create a product." };
  }

  const validationError = validateProductInput(input);
  if (validationError) {
    return { error: validationError };
  }

  const now = new Date().toISOString();
  const id = randomUUID();

  // Check for duplicate slug/sku
  const existingSlug = getProductBySlug(input.slug);
  if (existingSlug) {
    return { error: "A product with this slug already exists.", fieldErrors: { slug: "Slug already in use." } };
  }
  const existingSku = getProductBySku(input.sku);
  if (existingSku) {
    return { error: "A product with this SKU already exists.", fieldErrors: { sku: "SKU already in use." } };
  }

  const db = getDb();
  try {
    db.prepare(
      `INSERT INTO products
        (id, seller_id, title, slug, sku, category, unit_price_kobo, currency, moq, pack_size_label, stock_qty, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      sellerId,
      input.title.trim(),
      input.slug.trim(),
      input.sku.trim(),
      input.category.trim(),
      input.unitPriceKobo,
      input.currency ?? "NGN",
      input.moq,
      input.packSizeLabel?.trim() ?? null,
      input.stockQty ?? 0,
      input.status ?? "draft",
      now,
      now
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed")) {
      return { error: "A product with this slug or SKU already exists." };
    }
    return { error: "The product could not be created." };
  }

  const product = await getOwnedProduct(id);
  return product ? { product } : { error: "The product could not be saved." };
}

export async function updateProduct(
  productId: string,
  input: Partial<ProductInput>
): Promise<{ product?: ProductWithSeller; error?: string; fieldErrors?: Record<string, string>; status?: number }> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return { error: "Sign in to edit a product." };
  }

  const db = getDb();
  const ownership = assertProductOwner(db, productId, sellerId);
  if ("error" in ownership) {
    return { error: ownership.error, status: ownership.status };
  }

  const existing = ownership.product;

  // Validate only provided fields
  if (input.title !== undefined && (!input.title || input.title.trim().length === 0)) {
    return { error: "Title cannot be empty.", fieldErrors: { title: "Title is required." } };
  }
  if (input.slug !== undefined) {
    if (!input.slug || input.slug.trim().length === 0) {
      return { error: "Slug cannot be empty.", fieldErrors: { slug: "Slug is required." } };
    }
    if (!/^[a-z0-9-]+$/.test(input.slug)) {
      return { error: "Invalid slug format.", fieldErrors: { slug: "Slug must contain only lowercase letters, numbers, and hyphens." } };
    }
    if (input.slug !== existing.slug) {
      const existingSlug = getProductBySlug(input.slug);
      if (existingSlug && existingSlug.id !== productId) {
        return { error: "A product with this slug already exists.", fieldErrors: { slug: "Slug already in use." } };
      }
    }
  }
  if (input.sku !== undefined) {
    if (!input.sku || input.sku.trim().length === 0) {
      return { error: "SKU cannot be empty.", fieldErrors: { sku: "SKU is required." } };
    }
    if (input.sku !== existing.sku) {
      const existingSku = getProductBySku(input.sku);
      if (existingSku && existingSku.id !== productId) {
        return { error: "A product with this SKU already exists.", fieldErrors: { sku: "SKU already in use." } };
      }
    }
  }
  if (input.category !== undefined && (!input.category || input.category.trim().length === 0)) {
    return { error: "Category is required.", fieldErrors: { category: "Category is required." } };
  }
  if (input.unitPriceKobo !== undefined && (!Number.isInteger(input.unitPriceKobo) || input.unitPriceKobo < 0)) {
    return { error: "Unit price (kobo) must be a non-negative integer.", fieldErrors: { unitPriceKobo: "Invalid price." } };
  }
  if (input.moq !== undefined && (!Number.isInteger(input.moq) || input.moq < 1)) {
    return { error: "MOQ must be an integer of at least 1.", fieldErrors: { moq: "Invalid MOQ." } };
  }
  if (input.stockQty !== undefined && (!Number.isInteger(input.stockQty) || input.stockQty < 0)) {
    return { error: "Stock quantity must be a non-negative integer.", fieldErrors: { stockQty: "Invalid stock." } };
  }
  if (input.status !== undefined && !["draft", "active", "pending_review", "archived"].includes(input.status)) {
    return { error: "Invalid product status.", fieldErrors: { status: "Invalid status." } };
  }

  // Prevent sellers from publishing directly if moderation is enabled
  if (input.status === "active" && existing.status !== "active") {
    // Force to pending_review instead of active
    return { error: "Products must be submitted for review before going active.", fieldErrors: { status: "Submit for review instead." } };
  }

  const now = new Date().toISOString();
  const updates: string[] = [];
  const params: (string | number | null)[] = [];

  if (input.title !== undefined) { updates.push("title = ?"); params.push(input.title.trim()); }
  if (input.slug !== undefined) { updates.push("slug = ?"); params.push(input.slug.trim()); }
  if (input.sku !== undefined) { updates.push("sku = ?"); params.push(input.sku.trim()); }
  if (input.category !== undefined) { updates.push("category = ?"); params.push(input.category.trim()); }
  if (input.unitPriceKobo !== undefined) { updates.push("unit_price_kobo = ?"); params.push(input.unitPriceKobo); }
  if (input.currency !== undefined) { updates.push("currency = ?"); params.push(input.currency); }
  if (input.moq !== undefined) { updates.push("moq = ?"); params.push(input.moq); }
  if (input.packSizeLabel !== undefined) { updates.push("pack_size_label = ?"); params.push(input.packSizeLabel); }
  if (input.stockQty !== undefined) { updates.push("stock_qty = ?"); params.push(input.stockQty); }
  if (input.status !== undefined) { updates.push("status = ?"); params.push(input.status); }

  updates.push("updated_at = ?");
  params.push(now);
  params.push(productId);
  params.push(sellerId);

  db.prepare(`UPDATE products SET ${updates.join(", ")} WHERE id = ? AND seller_id = ?`).run(...params);

  const product = await getOwnedProduct(productId);
  return product ? { product } : { error: "The product could not be saved." };
}

export async function getOwnedProduct(productId: string): Promise<ProductWithSeller | null> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return null;
  }
  const product = getProductById(productId);
  if (!product || product.sellerId !== sellerId) {
    return null;
  }
  return withSeller(product);
}

export async function deleteProduct(productId: string): Promise<{ success?: boolean; error?: string }> {
  const sellerId = await getSessionSellerId();
  if (!sellerId) {
    return { error: "Sign in to delete a product." };
  }

  const db = getDb();
  const ownership = assertProductOwner(db, productId, sellerId);
  if ("error" in ownership) {
    return { error: ownership.error };
  }

  const info = db.prepare("DELETE FROM products WHERE id = ? AND seller_id = ?").run(productId, sellerId);
  if (info.changes !== 1) {
    return { error: "The product could not be deleted." };
  }
  return { success: true };
}

// Atomic stock deduction for checkout/webhook flows
export function deductStock(
  productId: string,
  quantity: number
): { success: boolean; error?: string } {
  const db = getDb();
  const { sql, params } = buildStockDeductionSQL(productId, quantity);
  const info = db.prepare(sql).run(...params);
  if (info.changes !== 1) {
    return { success: false, error: "Insufficient stock or product not active." };
  }
  return { success: true };
}

// Reserve stock (same as deduct, but for reservation)
export function reserveStock(
  productId: string,
  quantity: number
): { success: boolean; error?: string } {
  return deductStock(productId, quantity);
}

// Validate and reserve stock in a transaction (for order creation)
export function validateAndReserveStock(
  productId: string,
  quantity: number
): { success: boolean; error?: string; product?: ProductRecord } {
  const db = getDb();
  const row = db.prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ? AND status = 'active'`).get(productId) as ProductRow | undefined;
  if (!row) {
    return { success: false, error: "Product not found or not active." };
  }
  const product = toProduct(row);
  const validationError = validateOrderQuantity(quantity, product.moq, product.stockQty);
  if (validationError) {
    return { success: false, error: validationError };
  }
  const { sql, params } = buildStockDeductionSQL(productId, quantity);
  const info = db.prepare(sql).run(...params);
  if (info.changes !== 1) {
    return { success: false, error: "Insufficient stock." };
  }
  // Re-fetch the product to get updated stock quantity
  const updatedRow = db.prepare(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`).get(productId) as ProductRow | undefined;
  return { success: true, product: updatedRow ? toProduct(updatedRow) : product };
}

// Idempotent stock release for cancelled/abandoned orders
export function releaseStock(
  productId: string,
  quantity: number,
  options?: { orderId?: string; db?: Database.Database }
): { success: boolean; error?: string } {
  // Validate inputs
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return { success: false, error: "Invalid quantity." };
  }

  const db = options?.db ?? getDb();

  // Check if product exists
  const productRow = db.prepare(`SELECT id FROM products WHERE id = ?`).get(productId);
  if (!productRow) {
    return { success: false, error: "Product not found." };
  }

  // If orderId provided, check idempotency via stock_movements ledger
  if (options?.orderId) {
    const existingRelease = db
      .prepare(`SELECT 1 FROM stock_movements WHERE order_id = ? AND movement_type = 'release'`)
      .get(options.orderId);
    if (existingRelease) {
      // Already released - idempotent success
      return { success: true };
    }
  }

  // Increment stock_qty regardless of product status (active or archived)
  const info = db.prepare(
    `UPDATE products SET stock_qty = stock_qty + ? WHERE id = ?`
  ).run(quantity, productId);

  if (info.changes !== 1) {
    return { success: false, error: "Product not found." };
  }

  // Record the release in stock_movements ledger for idempotency
  if (options?.orderId) {
    const now = new Date().toISOString();
    const movementId = randomUUID();
    db.prepare(
      `INSERT INTO stock_movements (id, order_id, product_id, movement_type, quantity, created_at)
       VALUES (?, ?, ?, 'release', ?, ?)`
    ).run(movementId, options.orderId, productId, quantity, now);
  }

  return { success: true };
}
