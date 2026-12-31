"use client";

import { useActionState } from "react";
import { saveShopAction } from "@/app/actions/shops";
import type { ActionState, ShopProfileWithVendor } from "@/lib/types";

const initialState: ActionState = {};

type ShopFormProps = {
  shop?: ShopProfileWithVendor | null;
};

export function ShopForm({ shop }: ShopFormProps) {
  const [state, formAction, pending] = useActionState(
    saveShopAction,
    initialState,
  );

  return (
    <form action={formAction} className="flex w-full max-w-xl flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="plazaName" className="text-sm font-medium">
          Plaza name
        </label>
        <input
          id="plazaName"
          name="plazaName"
          defaultValue={shop?.plazaName ?? ""}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black"
        />
        {state.fieldErrors?.plazaName ? (
          <p className="text-sm text-red-700">{state.fieldErrors.plazaName}</p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="shopNumber" className="text-sm font-medium">
          Shop number
        </label>
        <input
          id="shopNumber"
          name="shopNumber"
          defaultValue={shop?.shopNumber ?? ""}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black"
        />
        {state.fieldErrors?.shopNumber ? (
          <p className="text-sm text-red-700">{state.fieldErrors.shopNumber}</p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="zone" className="text-sm font-medium">
          Market zone
        </label>
        <select
          id="zone"
          name="zone"
          defaultValue={shop?.zone ?? ""}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black"
        >
          <option value="">Choose a zone</option>
          <option value="Trade Fair">Trade Fair</option>
          <option value="Balogun">Balogun</option>
        </select>
        {state.fieldErrors?.zone ? (
          <p className="text-sm text-red-700">{state.fieldErrors.zone}</p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="whatsappNumber" className="text-sm font-medium">
          WhatsApp number
        </label>
        <input
          id="whatsappNumber"
          name="whatsappNumber"
          type="tel"
          defaultValue={shop?.whatsappNumber ?? ""}
          placeholder="+234 800 000 0000"
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-black"
        />
        {state.fieldErrors?.whatsappNumber ? (
          <p className="text-sm text-red-700">{state.fieldErrors.whatsappNumber}</p>
        ) : null}
        <p className="text-xs text-zinc-600">
          Used for pre-filled WhatsApp order links from your listings.
        </p>
      </div>
      {state.error ? (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
      {state.shopId ? (
        <p className="text-sm text-emerald-800">Shop profile saved.</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-zinc-900 px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save shop profile"}
      </button>
    </form>
  );
}
