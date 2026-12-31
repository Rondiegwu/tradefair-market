import "server-only";

export interface PaystackTransactionData {
  id: number;
  domain: string;
  status: string;
  reference: string;
  amount: number;
  message: string | null;
  gateway_response: string;
  paid_at: string;
  created_at: string;
  channel: string;
  currency: string;
  ip_address: string;
  metadata: Record<string, unknown>;
  log: Record<string, unknown> | null;
  fees: number;
  fees_split: unknown;
  authorization: Record<string, unknown> | null;
  customer: Record<string, unknown>;
  plan: unknown;
  split: Record<string, unknown>;
  order_id: unknown;
  paidAt: string;
  createdAt: string;
  requested_amount: number;
  pos_transaction_data: unknown;
  source: Record<string, unknown> | null;
  fees_breakdown: unknown;
}

export interface PaystackVerificationResponse {
  status: boolean;
  message: string;
  data: PaystackTransactionData;
}

export function ngnToKobo(ngn: number): number {
  return Math.round(ngn * 100);
}

export async function verifyPaystackTransaction(
  secretKey: string,
  reference: string,
  expectedKobo: number,
): Promise<{ verified: boolean; error?: string }> {
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${reference}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
    },
  );

  if (!response.ok) {
    return { verified: false, error: `HTTP ${response.status}: ${response.statusText}` };
  }

  const json: PaystackVerificationResponse = await response.json();

  if (!json.status) {
    return { verified: false, error: json.message };
  }

  const data = json.data;

  if (data.status !== "success") {
    return { verified: false, error: `Transaction status is "${data.status}", expected "success"` };
  }

  if (data.currency !== "NGN") {
    return { verified: false, error: `Currency is "${data.currency}", expected "NGN"` };
  }

  if (data.amount !== expectedKobo) {
    return {
      verified: false,
      error: `Amount mismatch: expected ${expectedKobo} kobo, got ${data.amount} kobo`,
    };
  }

  return { verified: true };
}