"use client";

import { useActionState } from "react";
import { addGroup, type AddGroupState } from "./actions";
import type { GroupTag } from "./GroupRow";

const initialState: AddGroupState = {};

export function AddGroupForm({ allTags }: { allTags: GroupTag[] }) {
  const [state, formAction, pending] = useActionState(addGroup, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">שם מלא של ראש המשפחה</label>
          <input name="headName" required placeholder="עמית בן יוסף" className="w-48 rounded-xl border border-zinc-200 p-2" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">טלפון ראש המשפחה</label>
          <input
            name="phone"
            type="tel"
            required
            placeholder="050-1234567"
            className="ltr-field w-40 rounded-xl border border-zinc-200 p-2"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">תווית</label>
          <input
            name="label"
            list="add-group-tag-options"
            required
            placeholder="משפחת תכלת"
            className="w-40 rounded-xl border border-zinc-200 p-2"
          />
          <datalist id="add-group-tag-options">
            {allTags.map((t) => (
              <option key={t.id} value={t.name} />
            ))}
          </datalist>
        </div>
      </div>
      <div>
        <textarea
          name="memberNames"
          rows={3}
          placeholder={"דנה\nאיתי"}
          className="w-full rounded-xl border border-zinc-200 p-2"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-ink">ילדים</label>
        <input
          name="childrenCount"
          type="number"
          min={0}
          placeholder="0"
          className="w-20 rounded-xl border border-zinc-200 p-2"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-full bg-gold-400 px-5 py-2 font-semibold text-ink disabled:opacity-50"
      >
        {pending ? "מוסיף/ה…" : "הוספת קבוצה"}
      </button>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
