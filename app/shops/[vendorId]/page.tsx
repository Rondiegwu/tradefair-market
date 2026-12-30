import { Suspense } from "react";
import { connection } from "next/server";
import { VerificationBadge } from "@/app/components/verification-badge";
import { getShopByVendorId } from "@/lib/dal/shops";

async function PublicShopContent({
  params,
}: {
  params: Promise<{ vendorId: string }>;
}) {
  const { vendorId } = await params;
  await connection();
  const shop = getShopByVendorId(vendorId);

  if (!shop) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-12">
        <h1 className="text-3xl font-semibold">Shop profile not available</h1>
        <p>This vendor does not have a shop profile yet.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <p className="text-sm text-zinc-600">{shop.vendor.displayName}</p>
      <h1 className="text-3xl font-semibold">Shop profile</h1>
      <VerificationBadge status={shop.verificationStatus} />
      <dl className="grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-sm font-medium text-zinc-600">Plaza name</dt>
          <dd>{shop.plazaName}</dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-zinc-600">Shop number</dt>
          <dd>{shop.shopNumber}</dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-zinc-600">Market zone</dt>
          <dd>{shop.zone}</dd>
        </div>
      </dl>
    </main>
  );
}

export default function PublicShopPage({
  params,
}: {
  params: Promise<{ vendorId: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-4 py-12">Loading shop profile...</p>}>
      <PublicShopContent params={params} />
    </Suspense>
  );
}
