import "server-only";

import { getDb } from "@/lib/db/client";
import { getSessionAdminId } from "@/lib/auth/session";
import { insertCategoriesIfMissing } from "@/lib/db/seed";
import { PHASE_TWO_CATEGORIES } from "@/lib/catalog/seed-data";
import type {
  CategoryPath,
  CategoryRecord,
  SpecificationDefinition,
} from "@/lib/types";

type CategoryRow = {
  id: string;
  name: string;
  parent_id: string | null;
  specification_definitions: string;
  created_at: string;
  updated_at: string;
};

function parseDefinitions(value: string): SpecificationDefinition[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.flatMap((item) => {
      if (
        typeof item === "object" &&
        item !== null &&
        "key" in item &&
        "label" in item &&
        "required" in item &&
        typeof item.key === "string" &&
        typeof item.label === "string" &&
        typeof item.required === "boolean"
      ) {
        return [
          {
            key: item.key,
            label: item.label,
            required: item.required,
          },
        ];
      }
      return [];
    });
  } catch {
    return [];
  }
}

function toCategory(row: CategoryRow): CategoryRecord {
  return {
    id: row.id,
    name: row.name,
    parentId: row.parent_id,
    specificationDefinitions: parseDefinitions(row.specification_definitions),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const CATEGORY_SELECT = `
  SELECT id, name, parent_id, specification_definitions, created_at, updated_at
  FROM categories
`;

export function listCategories(): CategoryRecord[] {
  const rows = getDb()
    .prepare(`${CATEGORY_SELECT} ORDER BY name`)
    .all() as CategoryRow[];
  return rows.map(toCategory);
}

export function listTopLevelCategories(): CategoryRecord[] {
  return listCategories().filter((category) => category.parentId === null);
}

export function listChildCategories(parentId: string): CategoryRecord[] {
  return listCategories().filter((category) => category.parentId === parentId);
}

export function getCategoryById(id: string): CategoryRecord | null {
  const row = getDb()
    .prepare(`${CATEGORY_SELECT} WHERE id = ?`)
    .get(id) as CategoryRow | undefined;
  return row ? toCategory(row) : null;
}

export function getCategoryDescendantIds(categoryId: string): string[] {
  const allCategories = listCategories();
  const result: string[] = [categoryId];
  const queue: string[] = [categoryId];

  while (queue.length > 0) {
    const parentId = queue.shift()!;
    for (const cat of allCategories) {
      if (cat.parentId === parentId && !result.includes(cat.id)) {
        result.push(cat.id);
        queue.push(cat.id);
      }
    }
  }

  return result;
}
export function getCategoryPath(categoryId: string): CategoryPath {
  const names: string[] = [];
  const seen = new Set<string>();
  let current = getCategoryById(categoryId);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    names.unshift(current.name);
    current = current.parentId ? getCategoryById(current.parentId) : null;
  }
  return { names };
}

export function wouldCreateCycle(
  categoryId: string,
  parentId: string | null,
): boolean {
  if (!parentId) {
    return false;
  }
  if (parentId === categoryId) {
    return true;
  }
  const seen = new Set<string>();
  let current = getCategoryById(parentId);
  while (current && !seen.has(current.id)) {
    if (current.id === categoryId) {
      return true;
    }
    seen.add(current.id);
    current = current.parentId ? getCategoryById(current.parentId) : null;
  }
  return false;
}

export function setCategoryParent(
  categoryId: string,
  parentId: string | null,
): { error?: string } {
  const category = getCategoryById(categoryId);
  if (!category) {
    return { error: "That category is not available." };
  }
  if (parentId && !getCategoryById(parentId)) {
    return { error: "Choose an existing parent category." };
  }
  if (wouldCreateCycle(categoryId, parentId)) {
    return { error: "A category cannot be placed under itself." };
  }

  const now = new Date().toISOString();
  getDb()
    .prepare("UPDATE categories SET parent_id = ?, updated_at = ? WHERE id = ?")
    .run(parentId, now, categoryId);
  return {};
}

export function removeCategory(categoryId: string): { error?: string } {
  const children = listChildCategories(categoryId);
  if (children.length > 0) {
    return { error: "Move or remove child categories before removing this one." };
  }
  const listings = getDb()
    .prepare("SELECT COUNT(*) AS count FROM listings WHERE category_id = ?")
    .get(categoryId) as { count: number };
  if (listings.count > 0) {
    return { error: "Move listings out of this category before removing it." };
  }
  getDb().prepare("DELETE FROM categories WHERE id = ?").run(categoryId);
  return {};
}

export async function addPhaseTwoDepartments(): Promise<{ error?: string }> {
  const adminId = await getSessionAdminId();
  if (!adminId) {
    return { error: "Only an admin can add catalog departments." };
  }

  insertCategoriesIfMissing(getDb(), PHASE_TWO_CATEGORIES);
  return {};
}
