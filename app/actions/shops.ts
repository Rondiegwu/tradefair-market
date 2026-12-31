"use server";

import { revalidatePath } from "next/cache";
import { getSessionAdminId, getSessionVendorId } from "@/lib/auth/session";
import { saveOwnedShop, setShopVerification } from "@/lib/dal/shops";
import {
  parseMarketZone,
  parseVerificationStatus,
  trimToNull,
} from "@/lib/validation";
import type { ActionState } from "@/lib/types";

function refreshShop(vendorId: string): void {
  revalidatePath("/seller/shop");
  revalidatePath(`/shops/${vendorId}`);
  revalidatePath("/admin/shops");
  // Also revalidate listing pages that might show WhatsApp links
  revalidatePath("/listings");
  revalidatePath("/catalog");
}

export async function saveShopAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const vendorId = await getSessionVendorId();
  if (!vendorId) {
    return { error: "Sign in as a vendor to save a shop profile." };
  }

  const saved = await saveOwnedShop({
    plazaName: trimToNull(formData.get("plazaName")),
    shopNumber: trimToNull(formData.get("shopNumber")),
    zone: parseMarketZone(formData.get("zone")),
    whatsappNumber: trimToNull(formData.get("whatsappNumber")),
  });

  if (!saved.shop) {
    return {
      error: saved.error ?? "The shop profile could not be saved.",
      fieldErrors: saved.fieldErrors,
    };
  }

  refreshShop(saved.shop.vendorId);
  return { shopId: saved.shop.id };
}

export async function setVerificationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const adminId = await getSessionAdminId();
  if (!adminId) {
    return { error: "Only an admin can change shop verification." };
  }

  const shopId = trimToNull(formData.get("shopId"));
  const status = parseVerificationStatus(formData.get("status"));
  if (!shopId || !status) {
    return { error: "Choose a shop and a verification status." };
  }

  const saved = await setShopVerification(shopId, status);
  if (!saved.shop) {
    return { error: saved.error ?? "The verification status could not be saved." };
  }

  refreshShop(saved.shop.vendorId);
  return { shopId: saved.shop.id };
}
