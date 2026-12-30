import type { VerificationStatus } from "@/lib/types";

type VerificationBadgeProps = {
  status: VerificationStatus;
};

export function VerificationBadge({ status }: VerificationBadgeProps) {
  const visible = status === "verified";
  const label = "Verified shop";

  if (!visible) {
    return null;
  }

  return (
    <p className="inline-flex rounded-md border border-emerald-700 bg-emerald-50 px-2 py-1 text-sm font-medium text-emerald-900">
      {label}
    </p>
  );
}
