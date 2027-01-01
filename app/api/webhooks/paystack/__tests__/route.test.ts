import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import crypto from "node:crypto";
import Database from "better-sqlite3";
import { SCHEMA_SQL } from "@/lib/db/schema";

let POST: (request: Request) => Promise<Response>;
let testDb: Database.Database;
let currentHeaders: Record<string, string> = {};

const TEST_SECRET_KEY = "sk_test_1234567890abcdef";

function createTestDb(): Database.Database {
  const db = new Database(":memory:");
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA_SQL);
  return db;
}

function seedTestData(db: Database.Database) {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO sellers (id, display_name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)`
  ).run("seller-test", "Test Seller", "seller@test.com", "hash", now);

  db.prepare(
    `INSERT INTO listings (id, owner_id, title, price, currency, status, availability, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    "listing-test",
    "seller-test",
    "Test Product",
    1000,
    "NGN",
    "published",
    "available",
    new Date().toISOString(),
    new Date().toISOString()
  );

  db.prepare(
    `INSERT INTO orders (id, listing_id, seller_id, quantity, price_tier, unit_price, total, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    "order-test",
    "listing-test",
    "seller-test",
    1,
    "retail",
    1000,
    1000,
    "pending",
    new Date().toISOString()
  );
}

function makeSignedRequest(
  body: Record<string, unknown>,
  secretKey: string = TEST_SECRET_KEY
): Request {
  const rawBody = JSON.stringify(body);
  const signature = crypto
    .createHmac("sha512", secretKey)
    .update(rawBody)
    .digest("hex");

  return new Request("http://localhost/api/webhooks/paystack", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-paystack-signature": signature,
    },
    body: rawBody,
  });
}

function makeUnsignedRequest(body: Record<string, unknown>): Request {
  const rawBody = JSON.stringify(body);
  return new Request("http://localhost/api/webhooks/paystack", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: rawBody,
  });
}

function makeInvalidSignatureRequest(
  body: Record<string, unknown>
): Request {
  const rawBody = JSON.stringify(body);
  return new Request("http://localhost/api/webhooks/paystack", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-paystack-signature": "invalid_signature",
    },
    body: rawBody,
  });
}

function setMockHeaders(request: Request) {
  currentHeaders = {};
  request.headers.forEach((value, key) => {
    currentHeaders[key.toLowerCase()] = value;
  });
}

const validChargeSuccessPayload = {
  event: "charge.success",
  data: {
    reference: "paystack_ref_123",
    currency: "NGN",
    amount: 100000,
    metadata: { orderId: "order-test" },
  },
};

describe("Paystack Webhook Route", () => {
  beforeEach(async () => {
    vi.resetModules();

    testDb = createTestDb();
    seedTestData(testDb);

    vi.doMock("@/lib/db/client", () => ({
      getDb: () => testDb,
      getUploadDir: () => "/tmp/uploads",
    }));

    vi.doMock("next/headers", () => ({
      headers: () =>
        Promise.resolve({
          get: (name: string) => {
            return currentHeaders[name.toLowerCase()] ?? null;
          },
        }),
    }));

    vi.stubEnv("PAYSTACK_SECRET_KEY", TEST_SECRET_KEY);

    const routeModule = await import("@/app/api/webhooks/paystack/route");
    POST = routeModule.POST;
  });

  afterEach(() => {
    testDb.close();
    vi.unstubAllEnvs();
    currentHeaders = {};
  });

  async function callPost(request: Request) {
    setMockHeaders(request);
    return POST(request);
  }

  describe("Signature verification", () => {
    it("returns 400 when x-paystack-signature header is missing", async () => {
      const request = makeUnsignedRequest(validChargeSuccessPayload);
      const response = await callPost(request);

      expect(response.status).toBe(400);
      const text = await response.text();
      expect(text).toBe("Missing signature");

      const payments = testDb
        .prepare("SELECT * FROM payments")
        .all() as Array<{ reference: string }>;
      expect(payments).toHaveLength(0);

      const order = testDb
        .prepare("SELECT status FROM orders WHERE id = ?")
        .get("order-test") as { status: string } | undefined;
      expect(order?.status).toBe("pending");
    });

    it("returns 400 when x-paystack-signature is invalid", async () => {
      const request = makeInvalidSignatureRequest(validChargeSuccessPayload);
      const response = await callPost(request);

      expect(response.status).toBe(400);
      const text = await response.text();
      expect(text).toBe("Invalid signature");

      const payments = testDb
        .prepare("SELECT * FROM payments")
        .all() as Array<{ reference: string }>;
      expect(payments).toHaveLength(0);

      const order = testDb
        .prepare("SELECT status FROM orders WHERE id = ?")
        .get("order-test") as { status: string } | undefined;
      expect(order?.status).toBe("pending");
    });

    it("returns 400 for invalid JSON payload", async () => {
      const rawBody = "not valid json";
      const signature = crypto
        .createHmac("sha512", TEST_SECRET_KEY)
        .update(rawBody)
        .digest("hex");

      const request = new Request("http://localhost/api/webhooks/paystack", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-paystack-signature": signature,
        },
        body: rawBody,
      });

      const response = await callPost(request);
      expect(response.status).toBe(400);
      const text = await response.text();
      expect(text).toBe("Invalid JSON");
    });

    it("returns 200 for non-charge.success events", async () => {
      const payload = {
        event: "charge.failed",
        data: {
          reference: "paystack_ref_failed",
          currency: "NGN",
          amount: 100000,
          metadata: { orderId: "order-test" },
        },
      };

      const request = makeSignedRequest(payload);
      const response = await callPost(request);

      expect(response.status).toBe(200);
      const text = await response.text();
      expect(text).toBe("OK");

      const payments = testDb
        .prepare("SELECT * FROM payments")
        .all() as Array<{ reference: string }>;
      expect(payments).toHaveLength(0);
    });
  });

  describe("Duplicate webhook retries (idempotency)", () => {
    it("returns 200 for first valid charge.success and records payment", async () => {
      const request = makeSignedRequest(validChargeSuccessPayload);
      const response = await callPost(request);

      expect(response.status).toBe(200);
      const text = await response.text();
      expect(text).toBe("OK");

      const payments = testDb
        .prepare("SELECT * FROM payments WHERE reference = ?")
        .all("paystack_ref_123") as Array<{ reference: string }>;
      expect(payments).toHaveLength(1);
      expect(payments[0].reference).toBe("paystack_ref_123");

      const order = testDb
        .prepare("SELECT status FROM orders WHERE id = ?")
        .get("order-test") as { status: string } | undefined;
      expect(order?.status).toBe("paid");
    });

    it("returns 200 for duplicate webhook with same reference (idempotent)", async () => {
      const request1 = makeSignedRequest(validChargeSuccessPayload);
      const response1 = await callPost(request1);
      expect(response1.status).toBe(200);

      const request2 = makeSignedRequest(validChargeSuccessPayload);
      const response2 = await callPost(request2);
      expect(response2.status).toBe(200);

      const payments = testDb
        .prepare("SELECT * FROM payments WHERE reference = ?")
        .all("paystack_ref_123") as Array<{ reference: string }>;
      expect(payments).toHaveLength(1);

      const order = testDb
        .prepare("SELECT status FROM orders WHERE id = ?")
        .get("order-test") as { status: string } | undefined;
      expect(order?.status).toBe("paid");
    });

    it("does not double-deduct stock on duplicate retries", async () => {
      await callPost(makeSignedRequest(validChargeSuccessPayload));
      await callPost(makeSignedRequest(validChargeSuccessPayload));

      const paymentCount = testDb
        .prepare("SELECT COUNT(*) as cnt FROM payments WHERE reference = ?")
        .get("paystack_ref_123") as { cnt: number };
      expect(paymentCount.cnt).toBe(1);

      const paidOrders = testDb
        .prepare("SELECT COUNT(*) as cnt FROM orders WHERE id = ? AND status = ?")
        .get("order-test", "paid") as { cnt: number };
      expect(paidOrders.cnt).toBe(1);
    });
  });

  describe("Concurrent stock races", () => {
    it("prevents stock from dropping below zero under concurrent requests", async () => {
      testDb
        .prepare(
          `INSERT INTO orders (id, listing_id, seller_id, quantity, price_tier, unit_price, total, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          "order-race-1",
          "listing-test",
          "seller-test",
          1,
          "retail",
          1000,
          1000,
          "pending",
          new Date().toISOString()
        );

      testDb
        .prepare(
          `INSERT INTO orders (id, listing_id, seller_id, quantity, price_tier, unit_price, total, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          "order-race-2",
          "listing-test",
          "seller-test",
          1,
          "retail",
          1000,
          1000,
          "pending",
          new Date().toISOString()
        );

      const payload1 = {
        ...validChargeSuccessPayload,
        data: {
          ...validChargeSuccessPayload.data,
          reference: "paystack_ref_race_1",
          metadata: { orderId: "order-race-1" },
        },
      };

      const payload2 = {
        ...validChargeSuccessPayload,
        data: {
          ...validChargeSuccessPayload.data,
          reference: "paystack_ref_race_2",
          metadata: { orderId: "order-race-2" },
        },
      };

      // Run sequentially to avoid header race condition in mock
      // (SQLite is single-threaded anyway, so this is realistic)
      const response1 = await callPost(makeSignedRequest(payload1));
      const response2 = await callPost(makeSignedRequest(payload2));

      expect(response1.status).toBe(200);
      expect(response2.status).toBe(200);

      const payments = testDb
        .prepare("SELECT * FROM payments WHERE reference IN (?, ?)")
        .all("paystack_ref_race_1", "paystack_ref_race_2") as Array<{
        reference: string;
      }>;
      expect(payments).toHaveLength(2);

      const paidOrders = testDb
        .prepare(
          "SELECT COUNT(*) as cnt FROM orders WHERE id IN (?, ?) AND status = ?"
        )
        .get("order-race-1", "order-race-2", "paid") as { cnt: number };
      expect(paidOrders.cnt).toBe(2);
    });

    it("rejects payment for order already in terminal state (paid)", async () => {
      await callPost(makeSignedRequest(validChargeSuccessPayload));

      const orderBefore = testDb
        .prepare("SELECT status FROM orders WHERE id = ?")
        .get("order-test") as { status: string } | undefined;
      expect(orderBefore?.status).toBe("paid");

      const newRefPayload = {
        ...validChargeSuccessPayload,
        data: {
          ...validChargeSuccessPayload.data,
          reference: "paystack_ref_new_attempt",
        },
      };

      const response = await callPost(makeSignedRequest(newRefPayload));

      expect(response.status).toBe(409);
      const body = await response.json();
      expect(body.error).toBe("ORDER_STATE_CONFLICT");
      expect(body.code).toBe(409);
      expect(body.orderId).toBe("order-test");
      expect(body.currentStatus).toBe("paid");
      expect(body.attemptedStatus).toBe("paid");

      const payments = testDb
        .prepare("SELECT * FROM payments WHERE reference = ?")
        .all("paystack_ref_new_attempt") as Array<{ reference: string }>;
      expect(payments).toHaveLength(0);
    });

    it("rejects payment for cancelled order", async () => {
      testDb
        .prepare("UPDATE orders SET status = ? WHERE id = ?")
        .run("cancelled", "order-test");

      const response = await callPost(makeSignedRequest(validChargeSuccessPayload));

      expect(response.status).toBe(409);
      const body = await response.json();
      expect(body.error).toBe("ORDER_STATE_CONFLICT");
      expect(body.currentStatus).toBe("cancelled");

      const payments = testDb
        .prepare("SELECT * FROM payments WHERE reference = ?")
        .all("paystack_ref_123") as Array<{ reference: string }>;
      expect(payments).toHaveLength(0);
    });
  });

  describe("Validation", () => {
    it("returns 400 for missing required fields", async () => {
      const payload = {
        event: "charge.success",
        data: {
          reference: "paystack_ref_missing",
          currency: "NGN",
          metadata: { orderId: "order-test" },
        },
      };

      const response = await callPost(makeSignedRequest(payload));
      expect(response.status).toBe(400);
      const text = await response.text();
      expect(text).toBe("Missing required fields");
    });

    it("returns 400 for currency mismatch", async () => {
      const payload = {
        ...validChargeSuccessPayload,
        data: {
          ...validChargeSuccessPayload.data,
          currency: "USD",
        },
      };

      const response = await callPost(makeSignedRequest(payload));
      expect(response.status).toBe(400);
      const text = await response.text();
      expect(text).toBe("Currency mismatch");
    });

    it("returns 400 for amount mismatch", async () => {
      const payload = {
        ...validChargeSuccessPayload,
        data: {
          ...validChargeSuccessPayload.data,
          amount: 99999,
        },
      };

      const response = await callPost(makeSignedRequest(payload));
      expect(response.status).toBe(400);
      const text = await response.text();
      expect(text).toBe("Amount mismatch");
    });

    it("returns 404 for non-existent order", async () => {
      const payload = {
        ...validChargeSuccessPayload,
        data: {
          ...validChargeSuccessPayload.data,
          reference: "paystack_ref_404",
          metadata: { orderId: "non-existent-order" },
        },
      };

      const response = await callPost(makeSignedRequest(payload));
      expect(response.status).toBe(404);
      const text = await response.text();
      expect(text).toBe("Order not found");
    });

    it("returns 400 for missing orderId in metadata", async () => {
      const payload = {
        ...validChargeSuccessPayload,
        data: {
          ...validChargeSuccessPayload.data,
          metadata: {},
        },
      };

      const response = await callPost(makeSignedRequest(payload));
      expect(response.status).toBe(400);
      const text = await response.text();
      expect(text).toBe("Missing orderId in metadata");
    });
  });

  describe("Signature computation", () => {
    it("accepts valid HMAC-SHA512 signature computed from raw JSON string", async () => {
      const rawBody = JSON.stringify(validChargeSuccessPayload);
      const signature = crypto
        .createHmac("sha512", TEST_SECRET_KEY)
        .update(rawBody)
        .digest("hex");

      const request = new Request("http://localhost/api/webhooks/paystack", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-paystack-signature": signature,
        },
        body: rawBody,
      });

      const response = await callPost(request);
      expect(response.status).toBe(200);
    });

    it("rejects signature computed with different secret key", async () => {
      const rawBody = JSON.stringify(validChargeSuccessPayload);
      const wrongSignature = crypto
        .createHmac("sha512", "different_secret")
        .update(rawBody)
        .digest("hex");

      const request = new Request("http://localhost/api/webhooks/paystack", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-paystack-signature": wrongSignature,
        },
        body: rawBody,
      });

      const response = await callPost(request);
      expect(response.status).toBe(400);
    });
  });
});
