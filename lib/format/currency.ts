/**
 * Format an amount in Naira (major units) as NGN currency string.
 * Uses Intl.NumberFormat with maximumFractionDigits: 0 for whole Naira display.
 */
export function formatNgn(amount: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Convert Naira (major units) to kobo (minor units) for Paystack.
 * 1 Naira = 100 kobo.
 */
export function nairaToKobo(naira: number): number {
  return Math.round(naira * 100);
}