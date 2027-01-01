import "server-only";

import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db/client";
import { transitionOrderStatus, type TransitionOrderResult } from "@/lib/dal/orders";
import type { Payment, PaymentOutcome } from "@/lib/types";

type PaymentRow = {
  id: string;
  order_id: string;
  amount: number;
  outcome: PaymentOutcome;
  paid_at: string | null;
  reference: string;
};

function toPayment(row: PaymentRow): Payment & { reference: string } {
  return {
    id: row.id,
    orderId: row.order_id,
    amount: row.amount,
    outcome: row.outcome,
    paidAt: row.paid_at,
    reference: row.reference,
  };
}

function isUniqueConstraintError(error: unknown): boolean {
  if (error instanceof Error) {
    return error.message.includes("UNIQUE constraint failed") || error.message.includes("SQLITE_CONSTRAINT");
  }
  return false;
}

export function recordPayment(
  orderId: string,
  amount: number,
  outcome: PaymentOutcome,
  reference: string,
): { payment?: Payment & { reference: string }; error?: string; conflict?: boolean } {
  const existing = getPaymentByReference(reference);
  if (existing) {
    return { payment: existing };
  }

  const now = new Date().toISOString();
  const id = randomUUID();
  const paidAt = outcome === "paid" ? now : null;

  const db = getDb();
  let orderTransitionFailed = false;
  let orderTransitionConflict = false;
  try {
    const tx = db.transaction(() => {
      db.prepare(
        `INSERT INTO payments
          (id, order_id, amount, outcome, paid_at, reference)
          VALUES (?, ?, ?, ?, ?, ?)`
      ).run(id, orderId, amount, outcome, paidAt, reference);

      let targetStatus: "paid" | "cancelled" | null = null;
      if (outcome === "paid") {
        targetStatus = "paid";
      } else if (outcome === "cancelled") {
        targetStatus = "cancelled";
      }

      if (targetStatus) {
        const result: TransitionOrderResult = transitionOrderStatus(orderId, targetStatus);
        if ("conflict" in result) {
          orderTransitionFailed = true;
          orderTransitionConflict = true;
          throw new Error(result.error);
        }
        if ("error" in result) {
          orderTransitionFailed = true;
          throw new Error(result.error);
        }
      }
    });
    tx();
  } catch (error) {
    if (orderTransitionFailed) {
      return { error: "The payment could not be recorded.", conflict: orderTransitionConflict };
    }
    const doubleCheck = getPaymentByReference(reference);
    if (doubleCheck && isUniqueConstraintError(error)) {
      return { payment: doubleCheck };
    }
    return { error: "The payment could not be recorded." };
  }

  const row = db
    .prepare(`SELECT * FROM payments WHERE id = ?`)
    .get(id) as PaymentRow | undefined;
  return row ? { payment: toPayment(row) } : { error: "The payment could not be recorded." };
}

export function getPaymentByOrder(
  orderId: string,
): (Payment & { reference: string }) | null {
  const row = getDb()
    .prepare(`SELECT * FROM payments WHERE order_id = ?`)
    .get(orderId) as PaymentRow | undefined;
  return row ? toPayment(row) : null;
}

export function getPaymentByReference(
  reference: string,
): (Payment & { reference: string }) | null {
  const row = getDb()
    .prepare(`SELECT * FROM payments WHERE reference = ?`)
    .get(reference) as PaymentRow | undefined;
  return row ? toPayment(row) : null;
}
