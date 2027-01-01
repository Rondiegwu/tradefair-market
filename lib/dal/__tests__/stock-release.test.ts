import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Database from "better-sqlite3";
import { SCHEMA_SQL } from "@/lib/db/schema";
import type { ProductInput } from "@/lib/types";

let activeDb: Database.Database;

const { mockGetSessionSellerId, mockGetSessionAdminId, mockGetSessionVendorId, mockGetSession } = vi.hoisted(() => ({
  mockGetSessionSellerId: vi.fn().mockResolvedValue("seller-1"),
  mockGetSessionAdminId: vi.fn().mockResolvedValue(undefined),
  mockGetSessionVendorId: vi.fn().mockResolvedValue("seller-1"),
  mockGetSession: vi.fn().mockResolvedValue({
    vendorId: "seller-1",
    adminId: undefined,
    sellerId: "seller-1",
  }),
}));

vi.mock("@/lib/auth/session", () => ({
  getSession: mockGetSession,
  getSessionSellerId: mockGetSessionSellerId,
  getSessionAdminId: mockGetSessionAdminId,
  getSessionVendorId: mockGetSessionVendorId,
}));

vi.mock("@/lib/db/client", () => ({
  getDb: () => activeDb,
  getUploadDir: () => "/tmp/uploads",
}));

import * as productsDal from "@/lib/dal/products";
import * as ordersDal from "@/lib/dal/orders";
import { releaseStock, validateAndReserveStock } from "@/lib/dal/products";
import { nairaToKobo } from "@/lib/format/currency";

function createTestDb(): Database.Database {
  const db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA_SQL);
  return db;
}

function seedSeller(db: Database.Database, id = "seller-1", email = "seller1@test.com"): void {
  db.prepare(
    `INSERT OR IGNORE INTO sellers (id, display_name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)`
  ).run(id, "Test Seller", email, "hash", new Date().toISOString());
}

function seedListing(db: Database.Database, id: string, sellerId = "seller-1"): void {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT OR IGNORE INTO listings
      (id, owner_id, title, price, wholesale_price, wholesale_min_quantity, currency, availability, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, sellerId, "Test Listing", 100, 80, 5, "NGN", "available", "published", now, now);
}

function makeProductInput(overrides: Partial<ProductInput> = {}): ProductInput {
  return {
    title: "Test Product",
    slug: "test-product",
    sku: "TEST-SKU-001",
    category: "Electronics",
    unitPriceKobo: 100000,
    currency: "NGN",
    moq: 5,
    packSizeLabel: "Pack of 5",
    stockQty: 100,
    status: "draft",
    ...overrides,
  };
}

describe("Naira to kobo conversion", () => {
  it("converts Naira to kobo correctly", () => {
    expect(nairaToKobo(1)).toBe(100); // 1 NGN = 100 kobo
    expect(nairaToKobo(10)).toBe(1000);
    expect(nairaToKobo(5000)).toBe(500000);
    expect(nairaToKobo(0)).toBe(0);
  });
});

describe("Stock release for cancelled orders", () => {
  beforeEach(() => {
    activeDb = createTestDb();
    seedSeller(activeDb, "seller-1", "seller1@test.com");
  });

  afterEach(() => {
    activeDb.close();
  });

  it("releases stock once when a pending order is cancelled and blocks duplicate cancellation", async () => {
    const created = await productsDal.createProduct(
      makeProductInput({ slug: "prod-cancel-1", sku: "SKU-CANCEL-1", stockQty: 50, moq: 10, status: "active" })
    );
    expect(created.product).toBeDefined();
    const productId = created.product!.id;
    seedListing(activeDb, productId, "seller-1");

    const reserved = await validateAndReserveStock(productId, 10);
    expect(reserved.success).toBe(true);

    const orderRes = await ordersDal.createOrderWithIdempotency(
      productId,
      "seller-1",
      10,
      "retail",
      100,
      1000,
      "NGN",
      "idem-cancel-1"
    );
    expect(orderRes.order).toBeDefined();

    const firstCancel = await ordersDal.transitionOrderStatus(orderRes.order!.id, "cancelled");
    expect("order" in firstCancel && firstCancel.order.status).toBe("cancelled");

    const secondCancel = await ordersDal.transitionOrderStatus(orderRes.order!.id, "cancelled");
    expect("order" in secondCancel && secondCancel.order.status).toBe("cancelled");

    const after = await productsDal.getProductById(productId);
    expect(after?.stockQty).toBe(50);
  });

  it("releases stock for archived products on cancellation", async () => {
    const created = await productsDal.createProduct(
      makeProductInput({ slug: "prod-arch-1", sku: "SKU-ARCH-1", stockQty: 30, moq: 5, status: "archived" })
    );
    expect(created.product).toBeDefined();
    const productId = created.product!.id;
    seedListing(activeDb, productId, "seller-1");

    const orderRes = await ordersDal.createOrderWithIdempotency(
      productId,
      "seller-1",
      5,
      "retail",
      100,
      500,
      "NGN",
      "idem-arch-1"
    );
    expect(orderRes.order).toBeDefined();

    const cancelRes = await ordersDal.transitionOrderStatus(orderRes.order!.id, "cancelled");
    expect("order" in cancelRes && cancelRes.order.status).toBe("cancelled");

    const after = await productsDal.getProductById(productId);
    expect(after?.stockQty).toBe(35);
  });

  it("expires stale pending orders and restores stock", async () => {
    const created = await productsDal.createProduct(
      makeProductInput({ slug: "prod-exp-1", sku: "SKU-EXP-1", stockQty: 100, moq: 5, status: "active" })
    );
    expect(created.product).toBeDefined();
    const productId = created.product!.id;
    seedListing(activeDb, productId, "seller-1");

    await validateAndReserveStock(productId, 10);
    const orderRes = await ordersDal.createOrderWithIdempotency(
      productId,
      "seller-1",
      10,
      "retail",
      100,
      1000,
      "NGN",
      "idem-exp-1"
    );
    expect(orderRes.order).toBeDefined();

    const staleIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    activeDb.prepare("UPDATE orders SET created_at = ? WHERE id = ?").run(staleIso, orderRes.order!.id);

    const expiredCount = ordersDal.expireStalePendingOrders(30);
    expect(expiredCount).toBe(1);

    const after = await productsDal.getProductById(productId);
    expect(after?.stockQty).toBe(100);
  });

  it("rejects invalid releaseStock quantities and missing products", () => {
    expect(releaseStock("missing-id", 10, { db: activeDb }).success).toBe(false);
    expect(releaseStock("prod-1", 0, { db: activeDb }).success).toBe(false);
    expect(releaseStock("prod-1", -5, { db: activeDb }).success).toBe(false);
    expect(releaseStock("prod-1", 2.5, { db: activeDb }).success).toBe(false);
  });
});
