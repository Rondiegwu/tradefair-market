#!/usr/bin/env bash
set -euo pipefail

DB_PATH="${1:-/home/elitist-computer/tradefair-market/data/tradefair.sqlite}"
BACKUP_DIR="${2:-/home/elitist-computer/backups/tradefair-market}"
KEEP_COUNT="${KEEP_COUNT:-14}"

if [[ ! -f "$DB_PATH" ]]; then
  echo "[ERROR] SQLite database not found: $DB_PATH" >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_FILE="$BACKUP_DIR/tradefair-${STAMP}.sqlite"
TMP_FILE="${OUT_FILE}.tmp"

echo "[INFO] Snapshotting $DB_PATH -> $OUT_FILE"

if node -e 'require("better-sqlite3")' >/dev/null 2>&1; then
  node - "$DB_PATH" "$TMP_FILE" <<'NODE'
const Database = require("better-sqlite3");
const [srcPath, dstPath] = process.argv.slice(2);

const src = new Database(srcPath, { readonly: true, fileMustExist: true });
try {
  src.backup(dstPath)
    .then(() => {
      src.close();
      process.exit(0);
    })
    .catch((err) => {
      console.error("[ERROR] better-sqlite3 backup failed:", err);
      try { src.close(); } catch {}
      process.exit(1);
    });
} catch (err) {
  console.error("[ERROR] better-sqlite3 backup init failed:", err);
  try { src.close(); } catch {}
  process.exit(1);
}
NODE
elif command -v sqlite3 >/dev/null 2>&1; then
  sqlite3 "$DB_PATH" ".backup '$TMP_FILE'"
else
  echo "[ERROR] Neither better-sqlite3 (via Node) nor sqlite3 CLI is available." >&2
  exit 1
fi

mv "$TMP_FILE" "$OUT_FILE"

echo "[INFO] Verifying backup integrity and schema invariants..."
node - "$OUT_FILE" <<'NODE'
const Database = require("better-sqlite3");
const [file] = process.argv.slice(2);

const db = new Database(file, { readonly: true, fileMustExist: true });
try {
  const integrity = db.pragma("integrity_check", { simple: true });
  if (integrity !== "ok") {
    throw new Error(`integrity_check failed: ${String(integrity)}`);
  }

  db.pragma("foreign_keys = ON");
  const fkIssues = db.pragma("foreign_key_check");
  if (Array.isArray(fkIssues) && fkIssues.length > 0) {
    throw new Error(`foreign_key_check failed: ${JSON.stringify(fkIssues)}`);
  }

  const tables = new Set(
    db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name)
  );
  for (const required of ["orders", "payments"]) {
    if (!tables.has(required)) {
      throw new Error(`Missing required table: ${required}`);
    }
  }

  if (tables.has("payments")) {
    const cols = new Set(db.pragma("table_info(payments)").map((c) => c.name));
    const refCol = cols.has("reference")
      ? "reference"
      : cols.has("paystack_reference")
        ? "paystack_reference"
        : null;
    if (refCol) {
      const dupes = db.prepare(`
        SELECT ${refCol} AS ref_val, COUNT(*) AS cnt
        FROM payments
        WHERE ${refCol} IS NOT NULL
        GROUP BY ${refCol}
        HAVING cnt > 1
      `).all();
      if (dupes.length > 0) {
        throw new Error(`Duplicate ${refCol} rows detected: ${dupes.length}`);
      }
    }
  }

  const orderCount = db.prepare("SELECT COUNT(*) AS cnt FROM orders").get().cnt;
  const paymentCount = db.prepare("SELECT COUNT(*) AS cnt FROM payments").get().cnt;
  console.log(`[OK] Backup verified: orders=${orderCount}, payments=${paymentCount}`);
} finally {
  db.close();
}
NODE

sha256sum "$OUT_FILE" > "${OUT_FILE}.sha256"

ls -1t "$BACKUP_DIR"/tradefair-*.sqlite 2>/dev/null | tail -n +"$((KEEP_COUNT + 1))" | while read -r old; do
  rm -f "$old" "${old}.sha256"
done

echo "[DONE] Snapshot ready: $OUT_FILE"
