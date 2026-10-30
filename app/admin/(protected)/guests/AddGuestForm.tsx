"use client";

import { useActionState } from "react";
import { addGuest, type AddGuestState } from "./actions";

const initialState: AddGuestState = {};

export function AddGuestForm() {
  const [state, formAction, pending] = useActionState(addGuest, initialState);

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <div>
        <label className="mb-1 block text-sm font-medium text-ink">שם האורח/ת</label>
        <input name="name" required className="w-48 rounded-xl border border-zinc-200 p-2" />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-ink">טלפון (לשליחת הזמנה בוואטסאפ)</label>
        <input
          name="phone"
          type="tel"
          required
          placeholder="050-1234567"
          className="ltr-field w-40 rounded-xl border border-zinc-200 p-2"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-gold-400 px-5 py-2 font-semibold text-ink disabled:opacity-50"
      >
        {pending ? "מוסיף/ה…" : "הוספת אורח/ת"}
      </button>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
