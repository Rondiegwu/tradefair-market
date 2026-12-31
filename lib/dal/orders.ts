import "server-only";

import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db/client";
import type { Order, OrderStatus, PriceTier } from "@/lib/types";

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
