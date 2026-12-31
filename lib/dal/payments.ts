import "server-only";

import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db/client";

type PaymentRow = {
  id: string;
  order_id: string;
  amount: number;
  outcome: string;
  paid_at: string | null;
};

function toPayment(row: PaymentRow) {
  return {
    id: row.id,
    orderId: row.order_id,
    amount: row.amount,
    outcome: row.outcome,
    paidAt: row.paid_at,
  };
}

export function recordPayment(
  orderId: string,
  amount: number,
  outcome: string,
): { payment?: ReturnType<typeof toPayment>; error?: string } {
  const now = new Date().toISOString();
  const id = randomUUID();
  const paidAt = outcome === "paid" ? now : null;
  getDb()
    .prepare(
      `INSERT INTO payments
        (id, order_id, amount, outcome, paid_at)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(id, orderId, amount, outcome, paidAt);
  const row = getDb()
    .prepare(`SELECT * FROM payments WHERE id = ?`)
    .get(id) as PaymentRow | undefined;
  return row ? { payment: toPayment(row) } : { error: "The payment could not be recorded." };
}

export function getPaymentByOrder(
  orderId: string,
): ReturnType<typeof toPayment> | null {
  const row = getDb()
    .prepare(`SELECT * FROM payments WHERE order_id = ?`)
    .get(orderId) as PaymentRow | undefined;
  return row ? toPayment(row) : null;
}
