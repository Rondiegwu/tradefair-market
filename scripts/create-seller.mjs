import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import Database from "better-sqlite3";

const [displayName, email, password, storeName = null] = process.argv.slice(2);
if (!displayName || !email || !password) {
  console.error("Usage: node scripts/create-seller.mjs <displayName> <email> <password> [storeName]");
  process.exit(1);
}

const salt = randomBytes(16).toString("hex");
const hash = scryptSync(password, salt, 64).toString("hex");
const passwordHash = `${salt}:${hash}`;
const normalizedEmail = email.trim().toLowerCase();
const id = `seller-${randomUUID().slice(0, 8)}`;
const slug = (storeName || displayName)
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");
const now = new Date().toISOString();

const db = new Database("data/tradefair.sqlite");
db.prepare(`
  INSERT INTO sellers (id, display_name, email, password_hash, store_name, slug, status, created_at)
  VALUES (?, ?, ?, ?, ?, ?, 'active', ?)
`).run(id, displayName.trim(), normalizedEmail, passwordHash, storeName, slug, now);

console.log(`Created seller: ${id} (${normalizedEmail})`);
db.close();
