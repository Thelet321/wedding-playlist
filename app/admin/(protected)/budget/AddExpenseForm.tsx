"use client";

import { useActionState } from "react";
import { useCanEdit } from "@/components/EditPermission";
import { addExpenseAction, type AddExpenseState } from "./actions";
import type { Payer } from "./PayerManager";

const initialState: AddExpenseState = {};

export function AddExpenseForm({ payers }: { payers: Payer[] }) {
  const [state, formAction, pending] = useActionState(addExpenseAction, initialState);
  const canEdit = useCanEdit();

  if (!canEdit) return null;

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">על מה</label>
          <input name="description" required placeholder="אולם, DJ, צלם…" className="w-48 rounded-xl border border-zinc-200 p-2" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">סכום (₪)</label>
          <input name="amount" type="number" min={0} step={1} required placeholder="0" className="w-28 rounded-xl border border-zinc-200 p-2" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">מי שילם/ה</label>
          <select name="payerId" required defaultValue="" className="w-40 rounded-xl border border-zinc-200 p-2">
            <option value="" disabled>
              בחירה…
            </option>
            {payers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={pending || payers.length === 0}
          className="rounded-full bg-gold-400 px-5 py-2 font-semibold text-ink disabled:opacity-50"
        >
          {pending ? "מוסיף/ה…" : "הוספת הוצאה"}
        </button>
      </div>
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-ink">הערות</label>
          <textarea name="notes" rows={2} placeholder="פרטים נוספים…" className="w-full rounded-xl border border-zinc-200 p-2" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">קבלות / צילומי מסך</label>
          <input
            name="receipts"
            type="file"
            accept="image/*"
            multiple
            className="block w-56 text-sm file:me-2 file:rounded-full file:border-0 file:bg-gold-100 file:px-3 file:py-1.5 file:text-xs"
          />
        </div>
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {payers.length === 0 && <p className="text-sm text-ink-muted">צריך קודם להוסיף לפחות משלם/ת אחד/ת למטה.</p>}
    </form>
  );
}
