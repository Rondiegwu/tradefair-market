import "server-only";

import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db/client";
import type { Order, OrderStatus, PriceTier } from "@/lib/types";
import { canTransitionOrder } from "@/lib/orders/state-machine";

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
  };
}

export function createOrder(
  listingId: string,
  sellerId: string,
  quantity: number,
  priceTier: PriceTier,
  unitPrice: number,
  total: number,
): { order?: Order; error?: string } {
  const now = new Date().toISOString();
  const id = randomUUID();
  getDb()
    .prepare(
      `INSERT INTO orders
        (id, listing_id, seller_id, quantity, price_tier, unit_price, total, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    )
    .run(id, listingId, sellerId, quantity, priceTier, unitPrice, total, now);
  const row = getDb()
    .prepare(`SELECT * FROM orders WHERE id = ?`)
    .get(id) as OrderRow | undefined;
  return row ? { order: toOrder(row) } : { error: "The order could not be created." };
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

    const updatedRow = getDb()
      .prepare(`SELECT * FROM orders WHERE id = ?`)
      .get(orderId) as OrderRow | undefined;

    return updatedRow ? { order: toOrder(updatedRow) } : { error: "The order could not be updated." };
  })();
}
