import { getPaymentByReference, recordPayment } from "@/lib/dal/payments";
import { getOrder } from "@/lib/dal/orders";
import { ngnToKobo } from "@/lib/payments/paystack-verify";
import { headers } from "next/headers";
import crypto from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    console.error("PAYSTACK_SECRET_KEY not configured");
    return new Response("Server configuration error", { status: 500 });
  }

  // Read raw body for signature verification
  const rawBody = await request.text();

  // Verify x-paystack-signature
  const headersList = await headers();
  const signature = headersList.get("x-paystack-signature");
  if (!signature) {
    console.warn("Missing x-paystack-signature header");
    return new Response("Missing signature", { status: 400 });
  }

  const expectedSignature = crypto
    .createHmac("sha512", secretKey)
    .update(rawBody)
    .digest("hex");

  const signatureBuffer = Buffer.from(signature, "hex");
  const expectedBuffer = Buffer.from(expectedSignature, "hex");

  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    console.warn("Invalid Paystack signature");
    return new Response("Invalid signature", { status: 400 });
  }

  // Parse the JSON body
  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    console.warn("Invalid JSON payload");
    return new Response("Invalid JSON", { status: 400 });
  }

  // Ignore non-charge.success events with HTTP 200
  const event = payload.event as string | undefined;
  if (event !== "charge.success") {
    return new Response("OK", { status: 200 });
  }

  const data = payload.data as Record<string, unknown> | undefined;
  if (!data) {
    console.warn("Missing data in charge.success event");
    return new Response("Missing data", { status: 400 });
  }

  const reference = data.reference as string | undefined;
  const currency = data.currency as string | undefined;
  const amount = data.amount as number | undefined;
  const metadata = data.metadata as Record<string, unknown> | undefined;

  if (!reference || !currency || amount === undefined) {
    console.warn("Missing required fields in charge.success data");
    return new Response("Missing required fields", { status: 400 });
  }

  // Deduplicate: check if payment already recorded
  const existingPayment = getPaymentByReference(reference);
  if (existingPayment) {
    // Already processed - idempotent success
    return new Response("OK", { status: 200 });
  }

  // Resolve orderId from metadata
  const orderId = (metadata?.orderId ?? metadata?.order_id) as string | undefined;
  if (!orderId) {
    console.warn("Missing orderId in metadata", { reference, metadata });
    return new Response("Missing orderId in metadata", { status: 400 });
  }

  // Look up the order
  const order = getOrder(orderId);
  if (!order) {
    console.warn("Order not found", { orderId, reference });
    return new Response("Order not found", { status: 404 });
  }

  // Reject orders in terminal states that cannot transition to paid
  const terminalStatuses = new Set<string>(["paid", "cancelled", "refunded", "fulfilled"]);
  if (terminalStatuses.has(order.status)) {
    console.warn("Order in terminal state, rejecting payment", {
      orderId,
      reference,
      orderStatus: order.status,
    });
    return new Response(
      JSON.stringify({
        error: "ORDER_STATE_CONFLICT",
        code: 409,
        orderId,
        currentStatus: order.status,
        attemptedStatus: "paid",
      }),
      { status: 409, headers: { "Content-Type": "application/json" } }
    );
  }

  // Verify currency and amount
  if (currency !== "NGN") {
    console.warn("Currency mismatch", { expected: "NGN", actual: currency, reference });
    return new Response("Currency mismatch", { status: 400 });
  }

  const expectedKobo = ngnToKobo(order.total);
  if (amount !== expectedKobo) {
    console.warn("Amount mismatch", { expected: expectedKobo, actual: amount, reference });
    return new Response("Amount mismatch", { status: 400 });
  }

  // Settle the payment
  const result = recordPayment(orderId, order.total, "paid", reference);
  if (result.conflict) {
    console.warn("Order state conflict during payment recording", {
      orderId,
      reference,
      error: result.error,
    });
    return new Response(
      JSON.stringify({
        error: "ORDER_STATE_CONFLICT",
        code: 409,
        orderId,
        currentStatus: order.status,
        attemptedStatus: "paid",
      }),
      { status: 409, headers: { "Content-Type": "application/json" } }
    );
  }
  if (!result.payment) {
    console.error("Failed to record payment", { error: result.error, orderId, reference });
    return new Response("Failed to record payment", { status: 500 });
  }

  return new Response("OK", { status: 200 });
}