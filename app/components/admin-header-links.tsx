"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface AdminHeaderLinksProps {
  displayName: string;
}

export function AdminHeaderLinks({ displayName }: AdminHeaderLinksProps) {
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith("/admin");

  if (!isAdminRoute) {
    return null;
  }

  return (
    <>
      <span>{displayName}</span>
      <Link href="/admin/shops" className="underline">
        Shop verification
      </Link>
      <Link href="/admin/categories" className="underline">
        Catalog departments
      </Link>
    </>
  );
}
