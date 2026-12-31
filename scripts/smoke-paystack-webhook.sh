#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000}"
WEBHOOK_PATH="/api/webhooks/paystack"
ENV_FILE="${ENV_FILE:-.env.local}"

if [ -z "${PAYSTACK_SECRET_KEY:-}" ] && [ -f "$ENV_FILE" ]; then
  PAYSTACK_SECRET_KEY="$(grep -E '^PAYSTACK_SECRET_KEY=' "$ENV_FILE" | head -n 1 | cut -d= -f2- | tr -d '"' | tr -d "'")"
fi

if [ -z "${PAYSTACK_SECRET_KEY:-}" ]; then
  echo "ERROR: PAYSTACK_SECRET_KEY not set" >&2
  exit 1
fi

ORDER_ID="${1:-1}"
AMOUNT_KOBO="${2:-500000}"
REF="${3:-smoke_ref_${ORDER_ID}_$(date +%s)}"

PAYLOAD="{\"event\":\"charge.success\",\"data\":{\"reference\":\"${REF}\",\"currency\":\"NGN\",\"amount\":${AMOUNT_KOBO},\"metadata\":{\"orderId\":\"${ORDER_ID}\"}}}"
SIG="$(printf '%s' "$PAYLOAD" | openssl dgst -sha512 -hmac "$PAYSTACK_SECRET_KEY" -r | awk '{print $1}')"

echo "1) Invalid signature check (expect 401)..."
CODE_401="$(curl -s -o /tmp/wh_401.txt -w '%{http_code}' -X POST "${BASE_URL}${WEBHOOK_PATH}" \
  -H 'Content-Type: application/json' \
  -H 'x-paystack-signature: invalid_sig' \
  -d "$PAYLOAD")"
echo "Status: $CODE_401 | Body: $(cat /tmp/wh_401.txt)"
test "$CODE_401" -eq 400 -o "$CODE_401" -eq 401

echo "2) Valid charge.success check (expect 200)..."
CODE_200="$(curl -s -o /tmp/wh_200.txt -w '%{http_code}' -X POST "${BASE_URL}${WEBHOOK_PATH}" \
  -H 'Content-Type: application/json' \
  -H "x-paystack-signature: ${SIG}" \
  -d "$PAYLOAD")"
echo "Status: $CODE_200 | Body: $(cat /tmp/wh_200.txt)"
test "$CODE_200" -eq 200

echo "3) Duplicate delivery check (expect 200 idempotent)..."
CODE_DUP="$(curl -s -o /tmp/wh_dup.txt -w '%{http_code}' -X POST "${BASE_URL}${WEBHOOK_PATH}" \
  -H 'Content-Type: application/json' \
  -H "x-paystack-signature: ${SIG}" \
  -d "$PAYLOAD")"
echo "Status: $CODE_DUP | Body: $(cat /tmp/wh_dup.txt)"
test "$CODE_DUP" -eq 200

echo "PASS: webhook smoke tests succeeded (ref=${REF})"
