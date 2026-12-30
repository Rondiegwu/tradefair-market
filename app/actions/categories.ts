"use server";

import { revalidatePath } from "next/cache";
import { getSessionAdminId } from "@/lib/auth/session";
import { addPhaseTwoDepartments, listCategories } from "@/lib/dal/categories";
import type { ActionState } from "@/lib/types";

export async function addPhaseTwoDepartmentsAction(): Promise<ActionState> {
  const adminId = await getSessionAdminId();
  if (!adminId) {
    return { error: "Only an admin can add catalog departments." };
  }

  const result = await addPhaseTwoDepartments();
  if (result.error) {
    return { error: result.error };
  }

  revalidatePath("/categories");
  revalidatePath("/categories/[categoryId]", "page");
  revalidatePath("/admin/categories");
  for (const category of listCategories()) {
    revalidatePath(`/categories/${category.id}`);
  }
  return {};
}

export async function addPhaseTwoDepartmentsFormAction(): Promise<void> {
  await addPhaseTwoDepartmentsAction();
}
