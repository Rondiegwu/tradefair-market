import "server-only";

import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db/client";
import type { Order, OrderStatus, PriceTier } from "@/lib/types";
import { canTransitionOrder } from "@/lib/orders/state-machine";
import { releaseStock } from "@/lib/dal/products";

type OrderRow = {
  id: string;
  listing_id: string;
  seller_id: string;
  quantity: number;
  price_tier: PriceTier;
  unit_price: number;
  total: number;
  status: OrderStatus;
  created_at: string;
  currency: string;
  idempotency_key: string | null;
  paystack_reference: string | null;
  authorization_url: string | null;
  access_code: string | null;
};

function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    listingId: row.listing_id,
    sellerId: row.seller_id,
    quantity: row.quantity,
    priceTier: row.price_tier,
    unitPrice: row.unit_price,
    total: row.total,
    status: row.status,
    createdAt: row.created_at,
    currency: row.currency,
    idempotencyKey: row.idempotency_key,
    paystackReference: row.paystack_reference,
    authorizationUrl: row.authorization_url,
    accessCode: row.access_code,
  };
}

export function createOrder(
  listingId: string,
  sellerId: string,
  quantity: number,
  priceTier: PriceTier,
  unitPrice: number,
  total: number,
  currency: string = "NGN",
): { order?: Order; error?: string } {
  const now = new Date().toISOString();
  const id = randomUUID();
  getDb()
    .prepare(
      `INSERT INTO orders
        (id, listing_id, seller_id, quantity, price_tier, unit_price, total, status, created_at, currency)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
    )
    .run(id, listingId, sellerId, quantity, priceTier, unitPrice, total, now, currency);
  const row = getDb()
    .prepare(`SELECT * FROM orders WHERE id = ?`)
    .get(id) as OrderRow | undefined;
  return row ? { order: toOrder(row) } : { error: "The order could not be created." };
}

export function createOrderWithIdempotency(
  listingId: string,
  sellerId: string,
  quantity: number,
  priceTier: PriceTier,
  unitPrice: number,
  total: number,
  currency: string,
  idempotencyKey: string,
): { order?: Order; error?: string; exists?: boolean } {
  const db = getDb();

  // Check for existing order with same idempotency key
  const existing = db
    .prepare(`SELECT * FROM orders WHERE idempotency_key = ?`)
    .get(idempotencyKey) as OrderRow | undefined;

  if (existing) {
    return { order: toOrder(existing), exists: true };
  }

  const now = new Date().toISOString();
  const id = randomUUID();

  try {
    db.prepare(
      `INSERT INTO orders
        (id, listing_id, seller_id, quantity, price_tier, unit_price, total, status, created_at, currency, idempotency_key)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`
    ).run(id, listingId, sellerId, quantity, priceTier, unitPrice, total, now, currency, idempotencyKey);

    const row = db
      .prepare(`SELECT * FROM orders WHERE id = ?`)
      .get(id) as OrderRow | undefined;
    return row ? { order: toOrder(row) } : { error: "The order could not be created." };
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed")) {
      // Race condition - another request created the order
      const existing = db
        .prepare(`SELECT * FROM orders WHERE idempotency_key = ?`)
        .get(idempotencyKey) as OrderRow | undefined;
      if (existing) {
        return { order: toOrder(existing), exists: true };
      }
    }
    return { error: "The order could not be created." };
  }
}

export function updateOrderPaystackInfo(
  orderId: string,
  paystackReference: string,
  authorizationUrl: string,
  accessCode: string,
): { order?: Order; error?: string } {
  const db = getDb();
  const info = db
    .prepare(
      `UPDATE orders
       SET paystack_reference = ?, authorization_url = ?, access_code = ?
       WHERE id = ?`
    )
    .run(paystackReference, authorizationUrl, accessCode, orderId);

  if (info.changes !== 1) {
    return { error: "The order could not be updated." };
  }

  const row = db
    .prepare(`SELECT * FROM orders WHERE id = ?`)
    .get(orderId) as OrderRow | undefined;
  return row ? { order: toOrder(row) } : { error: "The order could not be updated." };
}

export function getOrderByIdempotencyKey(
  idempotencyKey: string
): Order | null {
  const row = getDb()
    .prepare(`SELECT * FROM orders WHERE idempotency_key = ?`)
    .get(idempotencyKey) as OrderRow | undefined;
  return row ? toOrder(row) : null;
}

export function getOrderByPaystackReference(
  paystackReference: string
): Order | null {
  const row = getDb()
    .prepare(`SELECT * FROM orders WHERE paystack_reference = ?`)
    .get(paystackReference) as OrderRow | undefined;
  return row ? toOrder(row) : null;
}

export function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
): { order?: Order; error?: string } {
  getDb()
    .prepare(`UPDATE orders SET status = ? WHERE id = ?`)
    .run(status, orderId);
  const row = getDb()
    .prepare(`SELECT * FROM orders WHERE id = ?`)
    .get(orderId) as OrderRow | undefined;
  return row ? { order: toOrder(row) } : { error: "The order could not be updated." };
}

export function getOrder(orderId: string): Order | null {
  const row = getDb()
    .prepare(`SELECT * FROM orders WHERE id = ?`)
    .get(orderId) as OrderRow | undefined;
  return row ? toOrder(row) : null;
}

export type TransitionOrderResult =
  | { order: Order }
  | { conflict: true; error: string }
  | { error: string };

export function transitionOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
): TransitionOrderResult {
  return getDb().transaction(() => {
    const row = getDb()
      .prepare(`SELECT * FROM orders WHERE id = ?`)
      .get(orderId) as OrderRow | undefined;

    if (!row) {
      return { error: "Order not found" };
    }

    const currentStatus = row.status;

    if (currentStatus === nextStatus) {
      return { order: toOrder(row) };
    }

    if (!canTransitionOrder(currentStatus, nextStatus)) {
      const allowed = [
        "pending -> [paid, cancelled]",
        "paid -> [fulfilled, refunded]",
        "fulfilled -> [refunded]",
        "cancelled -> []",
        "refunded -> []",
        "failed -> []",
      ].join("; ");
      return {
        conflict: true,
        error: `Invalid status transition from ${currentStatus} to ${nextStatus}. Allowed: ${allowed}`,
      };
    }

    const info = getDb()
      .prepare(`UPDATE orders SET status = ? WHERE id = ? AND status = ?`)
      .run(nextStatus, orderId, currentStatus);

    if (info.changes !== 1) {
      return { error: "The order could not be updated." };
    }

    // If cancelling a pending order, release the reserved stock
    if (currentStatus === "pending" && nextStatus === "cancelled") {
      const listingId = row.listing_id;
      const quantity = row.quantity;
      const now = new Date().toISOString();

      // Check if stock was already released (idempotency)
      const existingRelease = getDb()
        .prepare(`SELECT 1 FROM orders WHERE id = ? AND stock_released_at IS NOT NULL`)
        .get(orderId);
      if (existingRelease) {
        // Already released, just update the status
        const updatedRow = getDb()
          .prepare(`SELECT * FROM orders WHERE id = ?`)
          .get(orderId) as OrderRow | undefined;
        return updatedRow ? { order: toOrder(updatedRow) } : { error: "The order could not be updated." };
      }

      // Find the product ID from the listing
      const productRow = getDb()
        .prepare(`SELECT id FROM products WHERE id = ?`)
        .get(listingId);
      
      if (productRow) {
        const releaseResult = releaseStock(listingId, quantity, {
          orderId,
          db: getDb()
        });
        if (!releaseResult.success) {
          // Log error but don't fail the status transition
          console.warn("Failed to release stock for cancelled order", {
            orderId,
            listingId,
            quantity,
            error: releaseResult.error
          });
        }
      }

      // Mark order as having released stock
      getDb()
        .prepare(`UPDATE orders SET stock_released_at = ? WHERE id = ?`)
        .run(now, orderId);
    }

    const updatedRow = getDb()
      .prepare(`SELECT * FROM orders WHERE id = ?`)
      .get(orderId) as OrderRow | undefined;

    return updatedRow ? { order: toOrder(updatedRow) } : { error: "The order could not be updated." };
  })();
}

/**
 * Expire stale pending orders and release their stock.
 * Finds all pending orders older than maxAgeMinutes and transitions them to cancelled,
 * releasing their reserved stock back to inventory.
 * 
 * @param maxAgeMinutes - Maximum age in minutes before a pending order is considered stale (default: 30 minutes)
 * @returns Number of orders cancelled
 */
export function expireStalePendingOrders(maxAgeMinutes: number = 30): number {
  const db = getDb();
  const cutoffTime = new Date(Date.now() - maxAgeMinutes * 60 * 1000).toISOString();

  // Find stale pending orders
  const staleOrders = db
    .prepare(`SELECT * FROM orders WHERE status = 'pending' AND created_at < ?`)
    .all(cutoffTime) as OrderRow[];

  let cancelledCount = 0;
  for (const order of staleOrders) {
    const result = transitionOrderStatus(order.id, "cancelled");
    if ("order" in result) {
      cancelledCount++;
    }
  }
  return cancelledCount;
}
