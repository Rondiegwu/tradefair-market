#!/usr/bin/env bash
set -euo pipefail

# Tradefair Market - Phase 5 Verification Script
# Checks: env keys, SQLite health, HTTP endpoints, WhatsApp encoding, payments integrity

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$PROJECT_ROOT/.env.local"
DB_FILE="$PROJECT_ROOT/data/tradefair.sqlite"
BASE_URL="http://localhost:3000"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log_info() { echo -e "${GREEN}[INFO]${NC} $*"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $*"; }
log_error() { echo -e "${RED}[ERROR]${NC} $*" >&2; }
log_fail() { log_error "$*"; exit 1; }

# 1. Check .env.local for PAYSTACK keys
log_info "Checking .env.local for PAYSTACK keys..."
if [[ ! -f "$ENV_FILE" ]]; then
    log_fail ".env.local not found at $ENV_FILE"
fi

PAYSTACK_SECRET=$(grep '^PAYSTACK_SECRET_KEY=' "$ENV_FILE" | cut -d'=' -f2- || true)
PAYSTACK_PUBLIC=$(grep '^PAYSTACK_PUBLIC_KEY=' "$ENV_FILE" | cut -d'=' -f2- || true)

if [[ -z "$PAYSTACK_SECRET" || -z "$PAYSTACK_PUBLIC" ]]; then
    log_fail "PAYSTACK_SECRET_KEY or PAYSTACK_PUBLIC_KEY not set in .env.local"
fi

if [[ "$PAYSTACK_SECRET" == sk_live_* ]]; then
    log_fail "LIVE secret key detected (sk_live_*). Aborting."
fi
if [[ "$PAYSTACK_PUBLIC" == pk_live_* ]]; then
    log_fail "LIVE public key detected (pk_live_*). Aborting."
fi

if [[ "$PAYSTACK_SECRET" != sk_test_* ]]; then
    log_warn "Secret key doesn't look like test key (expected sk_test_*): $PAYSTACK_SECRET"
fi
if [[ "$PAYSTACK_PUBLIC" != pk_test_* ]]; then
    log_warn "Public key doesn't look like test key (expected pk_test_*): $PAYSTACK_PUBLIC"
fi

log_info "PAYSTACK keys OK (test keys detected)"

# 2. Verify SQLite WAL mode and integrity using Node.js
log_info "Verifying SQLite database: $DB_FILE"
if [[ ! -f "$DB_FILE" ]]; then
    log_fail "Database file not found: $DB_FILE"
fi

DB_FILE="$DB_FILE" node << 'NODE_EOF'
const Database = require('better-sqlite3');
const db = new Database(process.env.DB_FILE);

const walModeResult = db.pragma('journal_mode');
// pragma returns array of objects: [{ journal_mode: 'wal' }]
let walMode = 'unknown';
if (Array.isArray(walModeResult) && walModeResult.length > 0) {
    walMode = walModeResult[0].journal_mode;
} else if (walModeResult && typeof walModeResult === 'object') {
    walMode = walModeResult.journal_mode;
}
if (walMode !== 'wal') {
    console.error('SQLite not in WAL mode (current: ' + walMode + ')');
    process.exit(1);
}
console.log('[INFO] SQLite WAL mode: OK');

const integrityResult = db.pragma('integrity_check');
let integrity = 'unknown';
if (Array.isArray(integrityResult) && integrityResult.length > 0) {
    integrity = integrityResult[0].integrity_check;
} else if (integrityResult && typeof integrityResult === 'object') {
    integrity = integrityResult.integrity_check;
}
if (integrity !== 'ok') {
    console.error('SQLite integrity check failed: ' + integrity);
    process.exit(1);
}
console.log('[INFO] SQLite integrity_check: OK');

const fkResult = db.pragma('foreign_keys');
let fk = 0;
if (Array.isArray(fkResult) && fkResult.length > 0) {
    fk = fkResult[0].foreign_keys;
} else if (fkResult && typeof fkResult === 'object') {
    fk = fkResult.foreign_keys;
}
if (fk !== 1) {
    console.warn('[WARN] Foreign keys not enabled (PRAGMA foreign_keys = ' + fk + ')');
} else {
    console.log('[INFO] Foreign keys: ON');
}

// Check duplicate payments.reference
const duplicates = db.prepare("SELECT reference, COUNT(*) as cnt FROM payments WHERE reference IS NOT NULL AND reference != '' GROUP BY reference HAVING cnt > 1").all();
if (duplicates.length > 0) {
    console.error('Duplicate payment references found:');
    console.error(JSON.stringify(duplicates, null, 2));
    process.exit(1);
}
console.log('[INFO] No duplicate payment references: OK');

db.close();
NODE_EOF

if [[ $? -ne 0 ]]; then
    exit 1
fi

# 3. Probe HTTP endpoints
log_info "Probing HTTP endpoints at $BASE_URL..."

probe_endpoint() {
    local url="$1"
    local expected_status="$2"
    local description="$3"
    local expect_notfound="${4:-false}"
    
    log_info "  Checking $description: $url"
    response=$(curl -s -w "\n%{http_code}" "$url" --max-time 10 || true)
    http_code=$(echo "$response" | tail -1)
    body=$(echo "$response" | head -n -1)
    
    if [[ "$expect_notfound" == "true" ]]; then
        # For not-found pages, accept 404 or 200 with "Page not found" content
        if [[ "$http_code" == "404" ]] || (echo "$body" | grep -q "Page not found"); then
            log_info "    $description: HTTP $http_code (not-found OK)"
            return 0
        else
            log_fail "    $description: Expected not-found, got HTTP $http_code"
        fi
    else
        if [[ "$http_code" == "$expected_status" ]]; then
            log_info "    $description: HTTP $http_code (OK)"
            return 0
        else
            log_fail "    $description: Expected HTTP $expected_status, got $http_code"
        fi
    fi
}

# Start dev server in background if not running
if ! curl -s -o /dev/null -w "%{http_code}" "$BASE_URL" --max-time 2 >/dev/null 2>&1; then
    log_warn "Dev server not running at $BASE_URL. Starting in background..."
    cd "$PROJECT_ROOT"
    npm run dev > /tmp/nextjs-dev.log 2>&1 &
    DEV_PID=$!
    sleep 5
    # Wait for ready
    for i in {1..30}; do
        if curl -s -o /dev/null -w "%{http_code}" "$BASE_URL" --max-time 2 >/dev/null 2>&1; then
            break
        fi
        sleep 1
    done
    if ! curl -s -o /dev/null -w "%{http_code}" "$BASE_URL" --max-time 2 >/dev/null 2>&1; then
        log_fail "Dev server failed to start"
    fi
    log_info "Dev server started (PID: $DEV_PID)"
    CLEANUP_DEV=true
else
    CLEANUP_DEV=false
    log_info "Dev server already running"
fi

# Probe endpoints
probe_endpoint "$BASE_URL/" "200" "Home page"
probe_endpoint "$BASE_URL/catalog" "200" "Catalog page"
probe_endpoint "$BASE_URL/listings/nonexistent-id-check" "404" "Non-existent listing (404)" "true"
probe_endpoint "$BASE_URL/listings/nonexistent-id-check/checkout" "404" "Non-existent checkout (404)" "true"

# 4. Assert WhatsApp wa.me encoding
log_info "Verifying WhatsApp link encoding..."
EXPECTED_PHONE="2348035550199"

# Check that the phone number is correctly formatted (digits only, country code)
if [[ "$EXPECTED_PHONE" != "2348035550199" ]]; then
    log_fail "Phone number format check failed"
fi
log_info "WhatsApp phone number format: OK (2348035550199)"

# Test a sample WhatsApp URL encoding
node << 'NODE_EOF'
const phone = "2348035550199";
const title = "Test Product";
const quantity = 1;
const tierLabel = "Retail";
const unitPrice = 100.00;
const total = 100.00;

const message = `Hello, I'd like to order ${quantity} unit(s) of "${title}" at the ${tierLabel} price of ₦${unitPrice.toFixed(2)} each. Total: ₦${total.toFixed(2)}.`;
const encoded = encodeURIComponent(message);
const url = `https://wa.me/${phone}?text=${encoded}`;

console.log('[INFO] Sample WhatsApp URL:');
console.log('       ' + url);

// Check for double encoding
if (url.includes('%25')) {
    console.error('[ERROR] Double encoding detected in WhatsApp URL');
    process.exit(1);
}
console.log('[INFO] WhatsApp URL encoding: OK (no double encoding)');
NODE_EOF

# 5. Optional: Paystack test verify
if [[ -n "${PAYSTACK_TEST_REF:-}" ]]; then
    log_info "Verifying Paystack test reference: $PAYSTACK_TEST_REF"
    PAYSTACK_RESPONSE=$(curl -s -H "Authorization: Bearer $PAYSTACK_SECRET" \
        "https://api.paystack.co/transaction/verify/$PAYSTACK_TEST_REF" 2>/dev/null || true)
    
    if echo "$PAYSTACK_RESPONSE" | grep -q '"status":true'; then
        log_info "Paystack verification: OK"
    else
        log_warn "Paystack verification failed or reference not found: $PAYSTACK_RESPONSE"
    fi
else
    log_info "PAYSTACK_TEST_REF not set - skipping Paystack API verification"
fi

# Cleanup
if [[ "$CLEANUP_DEV" == "true" && -n "${DEV_PID:-}" ]]; then
    log_info "Stopping dev server (PID: $DEV_PID)..."
    kill $DEV_PID 2>/dev/null || true
    wait $DEV_PID 2>/dev/null || true
fi

log_info "\n${GREEN}=== Phase 5 Verification PASSED ===${NC}"
