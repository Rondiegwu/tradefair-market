import "server-only";

import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db/client";
import { getSellerById } from "@/lib/dal/sellers";
import { getSessionAdminId, getSessionVendorId } from "@/lib/auth/session";
import type {
  MarketZone,
  ShopProfileRecord,
  ShopProfileWithVendor,
  Vendor,
  VerificationStatus,
} from "@/lib/types";

type ShopRow = {
  id: string;
  vendor_id: string;
  plaza_name: string;
  shop_number: string;
  zone: string;
  verification_status: string;
  whatsapp_number: string | null;
  created_at: string;
  updated_at: string;
};

export type ShopInput = {
  plazaName: string | null;
  shopNumber: string | null;
  zone: MarketZone | null;
  whatsappNumber: string | null;
};

export type ShopSaveResult = {
  shop?: ShopProfileWithVendor;
  error?: string;
  fieldErrors?: Record<string, string>;
};

function isMarketZone(value: string): value is MarketZone {
  return value === "Trade Fair" || value === "Balogun";
}

function isVerificationStatus(value: string): value is VerificationStatus {
  return value === "unverified" || value === "verified";
}

function toShop(row: ShopRow): ShopProfileRecord | null {
  if (!isMarketZone(row.zone) || !isVerificationStatus(row.verification_status)) {
    return null;
  }

  return {
    id: row.id,
    vendorId: row.vendor_id,
    plazaName: row.plaza_name,
    shopNumber: row.shop_number,
    zone: row.zone,
    verificationStatus: row.verification_status,
    whatsappNumber: row.whatsapp_number,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toVendor(vendorId: string): Vendor | null {
  const seller = getSellerById(vendorId);
  if (!seller) {
    return null;
  }
  return {
    id: seller.id,
    displayName: seller.displayName,
  };
}

function withVendor(shop: ShopProfileRecord): ShopProfileWithVendor | null {
  const vendor = toVendor(shop.vendorId);
  if (!vendor) {
    return null;
  }
  return { ...shop, vendor };
}

function getShopRowByVendorId(vendorId: string): ShopRow | undefined {
  return getDb()
    .prepare(
      `SELECT id, vendor_id, plaza_name, shop_number, zone, verification_status, whatsapp_number, created_at, updated_at
       FROM shop_profiles WHERE vendor_id = ?`,
    )
    .get(vendorId) as ShopRow | undefined;
}

function getShopRowById(shopId: string): ShopRow | undefined {
  return getDb()
    .prepare(
      `SELECT id, vendor_id, plaza_name, shop_number, zone, verification_status, whatsapp_number, created_at, updated_at
       FROM shop_profiles WHERE id = ?`,
    )
    .get(shopId) as ShopRow | undefined;
}

export function getShopByVendorId(
  vendorId: string,
): ShopProfileWithVendor | null {
  const row = getShopRowByVendorId(vendorId);
  if (!row) {
    return null;
  }
  const shop = toShop(row);
  return shop ? withVendor(shop) : null;
}

export function listShopProfiles(): ShopProfileWithVendor[] {
  const rows = getDb()
    .prepare(
      `SELECT id, vendor_id, plaza_name, shop_number, zone, verification_status, created_at, updated_at
       FROM shop_profiles ORDER BY updated_at DESC`,
    )
    .all() as ShopRow[];

  return rows
    .map(toShop)
    .map((shop) => (shop ? withVendor(shop) : null))
    .filter((shop): shop is ShopProfileWithVendor => shop !== null);
}

export function getShopFieldErrors(input: ShopInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.plazaName) {
    errors.plazaName = "Enter the plaza name.";
  }
  if (!input.shopNumber) {
    errors.shopNumber = "Enter the shop number.";
  }
  if (!input.zone) {
    errors.zone = "Choose Trade Fair or Balogun.";
  }
  return errors;
}

export async function getOwnedShop(): Promise<ShopProfileWithVendor | null> {
  const vendorId = await getSessionVendorId();
  if (!vendorId) {
    return null;
  }
  return getShopByVendorId(vendorId);
}

export async function saveOwnedShop(input: ShopInput): Promise<ShopSaveResult> {
  const vendorId = await getSessionVendorId();
  if (!vendorId) {
    return { error: "Sign in as a vendor to save a shop profile." };
  }

  const fieldErrors = getShopFieldErrors(input);
  if (Object.keys(fieldErrors).length > 0) {
    return {
      error: "Fix the missing or invalid shop details and try again.",
      fieldErrors,
    };
  }

  const plazaName = input.plazaName as string;
  const shopNumber = input.shopNumber as string;
  const zone = input.zone as MarketZone;
  const whatsappNumber = input.whatsappNumber ?? null;
  const now = new Date().toISOString();
  const existing = getShopRowByVendorId(vendorId);

  if (existing) {
    getDb()
      .prepare(
        `UPDATE shop_profiles
         SET plaza_name = ?, shop_number = ?, zone = ?, whatsapp_number = ?, updated_at = ?
         WHERE vendor_id = ?`,
      )
      .run(plazaName, shopNumber, zone, whatsappNumber, now, vendorId);
  } else {
    getDb()
      .prepare(
        `INSERT INTO shop_profiles (
           id, vendor_id, plaza_name, shop_number, zone, verification_status, whatsapp_number,
           created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, 'unverified', ?, ?, ?)`,
      )
      .run(randomUUID(), vendorId, plazaName, shopNumber, zone, whatsappNumber, now, now);
  }

  const shop = getShopByVendorId(vendorId);
  if (!shop) {
    return { error: "The shop profile could not be saved." };
  }
  return { shop };
}

export async function setShopVerification(
  shopId: string,
  status: VerificationStatus,
): Promise<ShopSaveResult> {
  const adminId = await getSessionAdminId();
  if (!adminId) {
    return { error: "Only an admin can change shop verification." };
  }

  const existing = getShopRowById(shopId);
  if (!existing) {
    return { error: "That shop profile is not available." };
  }

  const now = new Date().toISOString();
  getDb()
    .prepare(
      `UPDATE shop_profiles
       SET verification_status = ?, updated_at = ?
       WHERE id = ?`,
    )
    .run(status, now, shopId);

  const shop = getShopByVendorId(existing.vendor_id);
  if (!shop) {
    return { error: "The verification status could not be saved." };
  }
  return { shop };
}
