import type { OrderStatus } from "@/lib/types";

type ExtendedOrderStatus = OrderStatus | "fulfilled" | "refunded";

const ALLOWED_ORDER_TRANSITIONS: Record<ExtendedOrderStatus, ExtendedOrderStatus[]> = {
  pending: ["paid", "cancelled"],
  paid: ["fulfilled", "refunded"],
  fulfilled: ["refunded"],
  cancelled: [],
  refunded: [],
  failed: [],
} as const;

export function canTransitionOrder(
  currentStatus: OrderStatus,
  nextStatus: OrderStatus,
): boolean {
  const allowed = ALLOWED_ORDER_TRANSITIONS[currentStatus as ExtendedOrderStatus];
  return allowed.includes(nextStatus as ExtendedOrderStatus);
}

export function assertOrderTransition(
  currentStatus: OrderStatus,
  nextStatus: OrderStatus,
): void {
  if (!canTransitionOrder(currentStatus, nextStatus)) {
    const allowed = ALLOWED_ORDER_TRANSITIONS[currentStatus as ExtendedOrderStatus].join(", ") || "none";
    throw new Error(
      `Invalid order status transition: ${currentStatus} -> ${nextStatus}. Allowed: ${allowed}`,
    );
  }
}