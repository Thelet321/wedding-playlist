"use client";

import { useActionState } from "react";
import { findMyLinkAction, type FindLinkState } from "./actions";

const initialState: FindLinkState = {};

export default function FindPage() {
  const [state, formAction, pending] = useActionState(findMyLinkAction, initialState);

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-bold text-ink">מציאת הלינק שלי</h1>
      <p className="text-sm text-ink-muted">הזינו שם מלא וטלפון כדי להגיע לעמוד האישי שלכם.</p>
      <form action={formAction} className="flex w-full flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">שם מלא</label>
          <input name="name" required className="w-full rounded-xl border border-zinc-200 p-2" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">טלפון</label>
          <input
            name="phone"
            type="tel"
            required
            placeholder="050-1234567"
            className="ltr-field w-full rounded-xl border border-zinc-200 p-2"
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-gold-400 px-5 py-2.5 font-semibold text-ink disabled:opacity-50"
        >
          {pending ? "מחפש/ת…" : "מציאת הלינק שלי"}
        </button>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      </form>
    </div>
  );
}
