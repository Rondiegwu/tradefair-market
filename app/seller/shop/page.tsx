import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShopForm } from "@/app/components/shop-form";
import { VerificationBadge } from "@/app/components/verification-badge";
import { getSessionAdminId, getSessionVendorId } from "@/lib/auth/session";
import { getSellerById } from "@/lib/dal/sellers";
import { getOwnedShop } from "@/lib/dal/shops";

async function SellerShopContent() {
  const adminId = await getSessionAdminId();
  if (adminId) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-12">
        <h1 className="text-3xl font-semibold">Vendor shop form unavailable</h1>
        <p>Admins manage verification from the shop verification list.</p>
        <Link href="/admin/shops" className="underline">
          Open shop verification
        </Link>
      </main>
    );
  }

  const vendorId = await getSessionVendorId();
  if (!vendorId) {
    redirect("/sign-in");
  }

  const vendor = getSellerById(vendorId);
  const shop = await getOwnedShop();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <h1 className="text-3xl font-semibold">My shop</h1>
      <p className="text-zinc-700">
        {vendor?.displayName ?? "Vendor"} records the plaza, shop number, and
        market zone for this account.
      </p>
      {shop ? <VerificationBadge status={shop.verificationStatus} /> : null}
      <ShopForm key={shop?.updatedAt ?? "new"} shop={shop} />
      {shop ? (
        <Link href={`/shops/${shop.vendorId}`} className="underline">
          View public shop profile
        </Link>
      ) : null}
    </main>
  );
}

export default function SellerShopPage() {
  return (
    <Suspense fallback={<p className="px-4 py-12">Loading shop profile...</p>}>
      <SellerShopContent />
    </Suspense>
  );
}
