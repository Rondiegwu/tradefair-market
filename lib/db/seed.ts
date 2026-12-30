import "server-only";

import type Database from "better-sqlite3";
import { hashPassword } from "@/lib/auth/password";
import { PHASE_ONE_CATEGORIES, type CategorySeed } from "@/lib/catalog/seed-data";

const SELLER_A_ID = "seller-a";
const SELLER_B_ID = "seller-b";
const ADMIN_ID = "admin-1";

export function seedMarketplace(db: Database.Database): void {
  seedSellers(db);
  seedCategories(db, PHASE_ONE_CATEGORIES);
}

export function insertCategoriesIfMissing(
  db: Database.Database,
  categories: CategorySeed[],
): void {
  const now = new Date().toISOString();
  const insert = db.prepare(`
    INSERT INTO categories (
      id, name, parent_id, specification_definitions, created_at, updated_at
    )
    VALUES (
      @id, @name, @parentId, @specificationDefinitions, @createdAt, @updatedAt
    )
    ON CONFLICT(id) DO NOTHING
  `);

  const insertMany = db.transaction(() => {
    for (const category of categories) {
      insert.run({
        id: category.id,
        name: category.name,
        parentId: category.parentId,
        specificationDefinitions: JSON.stringify(category.specificationDefinitions),
        createdAt: now,
        updatedAt: now,
      });
    }
  });
  insertMany();
}

function seedSellers(db: Database.Database): void {
  const count = db.prepare("SELECT COUNT(*) AS count FROM sellers").get() as {
    count: number;
  };
  if (count.count === 0) {
    const sellerAPassword = process.env.SEED_SELLER_A_PASSWORD;
    const sellerBPassword = process.env.SEED_SELLER_B_PASSWORD;
    if (!sellerAPassword || !sellerBPassword) {
      throw new Error("Seed seller passwords are not configured.");
    }

    const insert = db.prepare(`
      INSERT INTO sellers (id, display_name, email, password_hash)
      VALUES (@id, @displayName, @email, @passwordHash)
    `);

    const insertMany = db.transaction(() => {
      insert.run({
        id: SELLER_A_ID,
        displayName: "Seller A",
        email: "seller-a@tradefair.local",
        passwordHash: hashPassword(sellerAPassword),
      });
      insert.run({
        id: SELLER_B_ID,
        displayName: "Seller B",
        email: "seller-b@tradefair.local",
        passwordHash: hashPassword(sellerBPassword),
      });
    });

    insertMany();
  }

  seedAdmin(db);
}

function seedCategories(db: Database.Database, categories: CategorySeed[]): void {
  const count = db.prepare("SELECT COUNT(*) AS count FROM categories").get() as {
    count: number;
  };
  if (count.count > 0) {
    return;
  }
  insertCategoriesIfMissing(db, categories);
}

function seedAdmin(db: Database.Database): void {
  const count = db.prepare("SELECT COUNT(*) AS count FROM admins").get() as {
    count: number;
  };
  if (count.count > 0) {
    return;
  }

  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword) {
    throw new Error("Seed admin password is not configured.");
  }

  db.prepare(
    `
    INSERT INTO admins (id, display_name, email, password_hash)
    VALUES (@id, @displayName, @email, @passwordHash)
  `,
  ).run({
    id: ADMIN_ID,
    displayName: "Market Admin",
    email: "admin@tradefair.local",
    passwordHash: hashPassword(adminPassword),
  });
}
