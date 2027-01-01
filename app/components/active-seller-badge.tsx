"use client";

import { usePathname } from "next/navigation";

interface ActiveSellerBadgeProps {
  label: string;
}

export function ActiveSellerBadge({ label }: ActiveSellerBadgeProps) {
  const pathname = usePathname();

  const shouldShow = pathname.startsWith("/seller") || pathname.startsWith("/shops");

  if (!shouldShow) {
    return null;
  }

  return (
    <span className="text-sm font-medium text-zinc-700">
      {label}
    </span>
  );
}