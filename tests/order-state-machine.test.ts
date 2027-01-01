import { describe, expect, it } from "vitest";
import { canTransitionOrder } from "../lib/orders/state-machine";

describe("order state machine", () => {
  it("allows valid forward transitions from pending", () => {
    expect(canTransitionOrder("pending", "paid")).toBe(true);
    expect(canTransitionOrder("pending", "cancelled")).toBe(true);
  });

  it("blocks transitions out of terminal or paid statuses", () => {
    expect(canTransitionOrder("paid", "paid")).toBe(false);
    expect(canTransitionOrder("paid", "cancelled")).toBe(false);
    expect(canTransitionOrder("cancelled", "paid")).toBe(false);
    expect(canTransitionOrder("cancelled", "cancelled")).toBe(false);
    expect(canTransitionOrder("failed", "paid")).toBe(false);
  });
});
