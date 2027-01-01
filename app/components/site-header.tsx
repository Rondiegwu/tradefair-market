import Link from "next/link";
import { getSessionAdminId, getSessionVendorId } from "@/lib/auth/session";
import { getAdminById } from "@/lib/dal/admins";
import { getSellerByIdFull } from "@/lib/dal/sellers";
import { signOutAction } from "@/app/actions/auth";
import { ActiveSellerBadge } from "./active-seller-badge";

export async function SiteHeader() {
  const vendorId = await getSessionVendorId();
  const adminId = await getSessionAdminId();
  const seller = vendorId ? getSellerByIdFull(vendorId) : null;
  const admin = adminId ? getAdminById(adminId) : null;

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="text-lg font-semibold">
          Tradefair Market
        </Link>
        <nav className="flex flex-wrap items-center gap-3 text-sm">
          <Link href="/categories" className="underline">
            Categories
          </Link>
          <Link href="/catalog" className="underline">
            Catalog
          </Link>
          {seller ? (
            <>
              <ActiveSellerBadge label={seller.storeName ?? seller.displayName} />
              <Link href="/seller/listings" className="underline">
                My listings
              </Link>
              <Link href="/seller/listings/new" className="underline">
                New listing
              </Link>
              <Link href="/seller/shop" className="underline">
                My shop
              </Link>
              <form action={signOutAction}>
                <button type="submit" className="underline">
                  Sign out
                </button>
              </form>
            </>
          ) : admin ? (
            <>
              <span>{admin.displayName}</span>
              <Link href="/admin/shops" className="underline">
                Shop verification
              </Link>
              <Link href="/admin/categories" className="underline">
                Catalog departments
              </Link>
              <form action={signOutAction}>
                <button type="submit" className="underline">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link href="/sign-in" className="underline">
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
