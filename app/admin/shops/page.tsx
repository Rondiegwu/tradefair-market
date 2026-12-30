import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { VerificationBadge } from "@/app/components/verification-badge";
import { VerificationToggle } from "@/app/components/verification-toggle";
import { getSessionAdminId, getSessionVendorId } from "@/lib/auth/session";
import { listShopProfiles } from "@/lib/dal/shops";

async function AdminShopsContent() {
  const vendorId = await getSessionVendorId();
  if (vendorId) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-12">
        <h1 className="text-3xl font-semibold">Verification unavailable</h1>
        <p>Only an admin can change shop verification.</p>
      </main>
    );
  }

  const adminId = await getSessionAdminId();
  if (!adminId) {
    redirect("/sign-in");
  }

  await connection();
  const shops = listShopProfiles();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <h1 className="text-3xl font-semibold">Shop verification</h1>
      <p className="text-zinc-700">
        Turn verification on or off for vendor shop profiles.
      </p>
      {shops.length === 0 ? (
        <p>No shop profiles have been saved yet.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {shops.map((shop) => (
            <li
              key={shop.id}
              className="flex flex-col gap-3 rounded-md border border-zinc-200 bg-white p-4"
            >
              <div className="flex flex-col gap-1">
                <p className="font-medium">{shop.vendor.displayName}</p>
                <p className="text-sm text-zinc-700">
                  {shop.plazaName}, shop {shop.shopNumber}, {shop.zone}
                </p>
                <p className="text-sm">
                  Status:{" "}
                  {shop.verificationStatus === "verified"
                    ? "Verified"
                    : "Unverified"}
                </p>
                <VerificationBadge status={shop.verificationStatus} />
              </div>
              <VerificationToggle
                key={`${shop.id}-${shop.verificationStatus}`}
                shopId={shop.id}
                status={shop.verificationStatus}
              />
              <Link href={`/shops/${shop.vendorId}`} className="text-sm underline">
                View public shop profile
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

export default function AdminShopsPage() {
  return (
    <Suspense fallback={<p className="px-4 py-12">Loading shop verification...</p>}>
      <AdminShopsContent />
    </Suspense>
  );
}
