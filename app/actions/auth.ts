"use server";

import { redirect } from "next/navigation";
import { authenticateAdmin } from "@/lib/dal/admins";
import { authenticateSeller } from "@/lib/dal/sellers";
import { getSession } from "@/lib/auth/session";
import type { ActionState } from "@/lib/types";

export async function signInAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const admin = authenticateAdmin(email, password);
  const seller = admin ? null : authenticateSeller(email, password);

  if (!admin && !seller) {
    return { error: "Email or password is incorrect." };
  }

  const session = await getSession();
  session.sellerId = undefined;
  session.vendorId = undefined;
  session.adminId = undefined;

  if (admin) {
    session.adminId = admin.id;
    await session.save();
    redirect("/admin/shops");
  }

  session.vendorId = seller?.id;
  await session.save();
  redirect("/seller/listings");
}

export async function signOutAction(): Promise<void> {
  const session = await getSession();
  session.destroy();
  redirect("/");
}
