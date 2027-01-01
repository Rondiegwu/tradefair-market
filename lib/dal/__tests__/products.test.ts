import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Database from "better-sqlite3";
import { SCHEMA_SQL } from "@/lib/db/schema";

// Hoisted mocks to ensure they're available at module load time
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
  getDb: vi.fn(),
  getUploadDir: () => "/tmp/uploads",
}));

import * as productsDal from "@/lib/dal/products";
import {
  validateProductInput,
  validateOrderQuantity,
  buildStockDeductionSQL,
  parseProductStatus,
} from "@/lib/validation";
import type { ProductInput, ProductStatus } from "@/lib/types";
import { getDb } from "@/lib/db/client";

// Test helpers - defined at module level
function createTestDb(): Database.Database {
  const db = new Database(":memory:");
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA_SQL);
  return db;
}

function seedSeller(db: Database.Database, id = "seller-test", email = "seller@test.com"): void {
  db.prepare(
    `INSERT INTO sellers (id, display_name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)`
  ).run(id, "Test Seller", email, "hash", new Date().toISOString());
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

async function switchSeller(sellerId: string) {
  mockGetSessionSellerId.mockResolvedValue(sellerId);
  mockGetSessionVendorId.mockResolvedValue(sellerId);
  mockGetSession.mockResolvedValue({
    vendorId: sellerId,
    adminId: undefined,
    sellerId: sellerId,
  });
}

describe("Product validation", () => {
  it("accepts valid product input", () => {
    const input = makeProductInput();
    expect(validateProductInput(input)).toBeNull();
  });

  it("rejects missing title", () => {
    const input = makeProductInput({ title: "" });
    expect(validateProductInput(input)).toBe("Title is required.");
  });

  it("rejects invalid slug format", () => {
    const input = makeProductInput({ slug: "Test Product" });
    expect(validateProductInput(input)).toBe("Slug must contain only lowercase letters, numbers, and hyphens.");
  });

  it("rejects missing SKU", () => {
    const input = makeProductInput({ sku: "" });
    expect(validateProductInput(input)).toBe("SKU is required.");
  });

  it("rejects missing category", () => {
    const input = makeProductInput({ category: "" });
    expect(validateProductInput(input)).toBe("Category is required.");
  });

  it("rejects negative unit price", () => {
    const input = makeProductInput({ unitPriceKobo: -1 });
    expect(validateProductInput(input)).toBe("Unit price (kobo) must be a non-negative integer.");
  });

  it("rejects non-integer unit price", () => {
    const input = makeProductInput({ unitPriceKobo: 100.5 });
    expect(validateProductInput(input)).toBe("Unit price (kobo) must be a non-negative integer.");
  });

  it("rejects MOQ below 1", () => {
    const input = makeProductInput({ moq: 0 });
    expect(validateProductInput(input)).toBe("Minimum order quantity (MOQ) must be an integer of at least 1.");
  });

  it("rejects negative stock quantity", () => {
    const input = makeProductInput({ stockQty: -1 });
    expect(validateProductInput(input)).toBe("Stock quantity must be a non-negative integer.");
  });

  it("rejects invalid status", () => {
    const input = makeProductInput({ status: "invalid" as ProductStatus });
    expect(validateProductInput(input)).toBe("Invalid product status.");
  });

  it("rejects non-NGN currency", () => {
    const input = makeProductInput({ currency: "USD" });
    expect(validateProductInput(input)).toBe("Currency must be NGN.");
  });
});

describe("Order quantity validation", () => {
  it("accepts valid quantity >= MOQ and <= stock", () => {
    expect(validateOrderQuantity(10, 5, 100)).toBeNull();
  });

  it("rejects quantity below MOQ", () => {
    expect(validateOrderQuantity(3, 5, 100)).toBe("Quantity must be at least the MOQ of 5.");
  });

  it("rejects quantity above stock", () => {
    expect(validateOrderQuantity(150, 5, 100)).toBe("Quantity exceeds available stock of 100.");
  });

  it("rejects non-integer quantity", () => {
    expect(validateOrderQuantity(10.5, 5, 100)).toBe("Quantity must be a whole number of at least 1.");
  });

  it("rejects zero quantity", () => {
    expect(validateOrderQuantity(0, 5, 100)).toBe("Quantity must be a whole number of at least 1.");
  });
});

describe("Stock deduction SQL builder", () => {
  it("generates correct SQL and params", () => {
    const { sql, params } = buildStockDeductionSQL("prod-123", 5);
    expect(sql).toBe("UPDATE products SET stock_qty = stock_qty - ? WHERE id = ? AND status = 'active' AND stock_qty >= ?");
    expect(params).toEqual([5, "prod-123", 5]);
  });
});

describe("Product status parsing", () => {
  it("parses valid statuses", () => {
    expect(parseProductStatus("draft")).toBe("draft");
    expect(parseProductStatus("active")).toBe("active");
    expect(parseProductStatus("pending_review")).toBe("pending_review");
    expect(parseProductStatus("archived")).toBe("archived");
  });

  it("returns null for invalid status", () => {
    expect(parseProductStatus("invalid")).toBeNull();
    expect(parseProductStatus(null)).toBeNull();
  });
});

describe("Products DAL with in-memory SQLite", () => {
  let testDb: Database.Database;

  function createTestDb(): Database.Database {
    const db = new Database(":memory:");
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    db.exec(SCHEMA_SQL);
    return db;
  }

  function seedSeller(db: Database.Database, id = "seller-test", email = "seller@test.com"): void {
    db.prepare(
      `INSERT INTO sellers (id, display_name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)`
    ).run(id, "Test Seller", email, "hash", new Date().toISOString());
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

  async function switchSeller(sellerId: string) {
    mockGetSessionSellerId.mockResolvedValue(sellerId);
    mockGetSessionVendorId.mockResolvedValue(sellerId);
    mockGetSession.mockResolvedValue({
      vendorId: sellerId,
      adminId: undefined,
      sellerId: sellerId,
    });
  }


  beforeEach(async () => {
    vi.resetModules();
    testDb = createTestDb();
    seedSeller(testDb, "seller-1", "seller1@test.com");
    seedSeller(testDb, "seller-2", "seller2@test.com");

    // Reset mocks
    mockGetSessionSellerId.mockReset();
    mockGetSessionAdminId.mockReset();
    mockGetSessionVendorId.mockReset();
    mockGetSession.mockReset();
    
    mockGetSessionSellerId.mockResolvedValue("seller-1");
    mockGetSessionAdminId.mockResolvedValue(undefined);
    mockGetSessionVendorId.mockResolvedValue("seller-1");
    mockGetSession.mockResolvedValue({
      vendorId: "seller-1",
      adminId: undefined,
      sellerId: "seller-1",
    });

    const mockGetDbFn = vi.fn(() => testDb);
    
    vi.doMock("@/lib/db/client", () => ({
      getDb: mockGetDbFn,
      getUploadDir: () => "/tmp/uploads",
    }));

    // Re-import the DAL with mocks
    await vi.importActual("@/lib/dal/products");
    // Set the mock getDb after import
    (getDb as unknown as ReturnType<typeof vi.fn>).mockImplementation(() => testDb);
  });

  afterEach(() => {
    testDb.close();
    vi.unstubAllEnvs();
  });

  it("creates a product for authenticated seller", async () => {
    const input = makeProductInput();
    const result = await productsDal.createProduct(input);
    expect(result.product).toBeDefined();
    expect(result.product?.title).toBe("Test Product");
    expect(result.product?.sellerId).toBe("seller-1");
    expect(result.product?.status).toBe("draft");
  });

  it("rejects duplicate slug", async () => {
    const input = makeProductInput();
    await productsDal.createProduct(input);
    const result = await productsDal.createProduct(input);
    expect(result.error).toContain("already exists");
  });

  it("rejects duplicate SKU", async () => {
    await productsDal.createProduct(makeProductInput({ slug: "product-1", sku: "SKU-001" }));
    const result = await productsDal.createProduct(makeProductInput({ slug: "product-2", sku: "SKU-001" }));
    expect(result.error).toContain("already exists");
  });

  it("prevents non-owner from accessing product (404)", async () => {
    const input = makeProductInput();
    const result = await productsDal.createProduct(input);
    const productId = result.product!.id;

    await switchSeller("seller-2");

    const product = await productsDal.getOwnedProduct(productId);
    expect(product).toBeNull();
  });

  it("allows owner to update product", async () => {
    const input = makeProductInput();
    const result = await productsDal.createProduct(input);
    const productId = result.product!.id;

    const updated = await productsDal.updateProduct(productId, { title: "Updated Title" });
    expect(updated.product?.title).toBe("Updated Title");
  });

  it("prevents seller from publishing directly (requires review)", async () => {
    const input = makeProductInput({ status: "draft" });
    const result = await productsDal.createProduct(input);
    const productId = result.product!.id;

    const updated = await productsDal.updateProduct(productId, { status: "active" });
    expect(updated.error).toBe("Products must be submitted for review before going active.");
  });

  it("allows updating to pending_review", async () => {
    const input = makeProductInput({ status: "draft" });
    const result = await productsDal.createProduct(input);
    const productId = result.product!.id;

    const updated = await productsDal.updateProduct(productId, { status: "pending_review" });
    expect(updated.product?.status).toBe("pending_review");
  });

  it("allows owner to delete product", async () => {
    const input = makeProductInput();
    const result = await productsDal.createProduct(input);
    const productId = result.product!.id;

    const deleted = await productsDal.deleteProduct(productId);
    expect(deleted.success).toBe(true);

    const product = await productsDal.getOwnedProduct(productId);
    expect(product).toBeNull();
  });

  it("prevents non-owner from deleting product", async () => {
    const input = makeProductInput();
    const result = await productsDal.createProduct(input);
    const productId = result.product!.id;

    await switchSeller("seller-2");

    const deleted = await productsDal.deleteProduct(productId);
    expect(deleted.error).toBe("Product not found");
  });

  it("atomic stock deduction succeeds when stock sufficient", async () => {
    const input = makeProductInput({ stockQty: 50 });
    const result = await productsDal.createProduct(input);
    const productId = result.product!.id;

    // Set to active for stock deduction
    testDb.prepare("UPDATE products SET status = 'active' WHERE id = ?").run(productId);

    const deduction = productsDal.deductStock(productId, 10);
    expect(deduction.success).toBe(true);

    const product = testDb.prepare("SELECT stock_qty FROM products WHERE id = ?").get(productId) as { stock_qty: number };
    expect(product.stock_qty).toBe(40);
  });

  it("atomic stock deduction fails when stock insufficient", async () => {
    const input = makeProductInput({ stockQty: 5 });
    const result = await productsDal.createProduct(input);
    const productId = result.product!.id;

    testDb.prepare("UPDATE products SET status = 'active' WHERE id = ?").run(productId);

    const deduction = productsDal.deductStock(productId, 10);
    expect(deduction.success).toBe(false);
    expect(deduction.error).toBe("Insufficient stock or product not active.");

    const product = testDb.prepare("SELECT stock_qty FROM products WHERE id = ?").get(productId) as { stock_qty: number };
    expect(product.stock_qty).toBe(5); // Stock unchanged
  });

  it("atomic stock deduction fails for inactive product", async () => {
    const input = makeProductInput({ stockQty: 50 });
    const result = await productsDal.createProduct(input);
    const productId = result.product!.id;

    // Product is draft, not active
    const deduction = productsDal.deductStock(productId, 10);
    expect(deduction.success).toBe(false);
  });

  it("validateAndReserveStock validates MOQ and stock", async () => {
    const input = makeProductInput({ stockQty: 50, moq: 10 });
    const result = await productsDal.createProduct(input);
    const productId = result.product!.id;

    testDb.prepare("UPDATE products SET status = 'active' WHERE id = ?").run(productId);

    // Below MOQ
    let reservation = productsDal.validateAndReserveStock(productId, 5);
    expect(reservation.success).toBe(false);
    expect(reservation.error).toContain("MOQ");

    // Above stock
    reservation = productsDal.validateAndReserveStock(productId, 100);
    expect(reservation.success).toBe(false);
    expect(reservation.error).toContain("stock");

    // Valid - reserve 15 units from 50 stock
    reservation = productsDal.validateAndReserveStock(productId, 15);
    expect(reservation.success).toBe(true);
    expect(reservation.product?.stockQty).toBe(35);
  });

  it("lists seller products only", async () => {
    await productsDal.createProduct(makeProductInput({ slug: "p1", sku: "SKU-1" }));
    await productsDal.createProduct(makeProductInput({ slug: "p2", sku: "SKU-2" }));

    await switchSeller("seller-2");

    const products = productsDal.listSellerProducts("seller-2");
    expect(products).toHaveLength(0);
  });

  it("public API only returns active products", async () => {
    await productsDal.createProduct(makeProductInput({ slug: "active-1", sku: "SKU-A1", status: "active" }));
    await productsDal.createProduct(makeProductInput({ slug: "draft-1", sku: "SKU-D1", status: "draft" }));

    testDb.prepare("UPDATE products SET status = 'active' WHERE slug = 'active-1'").run();

    const activeProducts = productsDal.listActiveProducts();
    const activeSlugs = activeProducts.map(p => p.slug);
    expect(activeSlugs).toContain("active-1");
    expect(activeSlugs).not.toContain("draft-1");
  });
});
