"use client";

import { useActionState } from "react";
import { setVerificationAction } from "@/app/actions/shops";
import type { ActionState, VerificationStatus } from "@/lib/types";

const initialState: ActionState = {};

type VerificationToggleProps = {
  shopId: string;
  status: VerificationStatus;
};

export function VerificationToggle({
  shopId,
  status,
}: VerificationToggleProps) {
  const [state, formAction, pending] = useActionState(
    setVerificationAction,
    initialState,
  );
  const nextStatus = status === "verified" ? "unverified" : "verified";

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="shopId" value={shopId} />
      <input type="hidden" name="status" value={nextStatus} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md border border-zinc-400 px-3 py-2 text-sm font-medium disabled:opacity-60"
      >
        {pending
          ? "Saving..."
          : status === "verified"
            ? "Turn verification off"
            : "Turn verification on"}
      </button>
      {state.error ? (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
