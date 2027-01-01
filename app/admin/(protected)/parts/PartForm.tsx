"use client";

import { useActionState, useState } from "react";
import { useCanEdit } from "@/components/EditPermission";
import { updateEventPart, type PartFormState } from "./actions";
import { computePerPersonQuota, computeTotalSlots } from "@/lib/songs/quota";

const initialState: PartFormState = {};

export function PartForm({
  part,
  totalComingPeople,
}: {
  part: {
    id: string;
    label: string;
    durationMinutes: number;
    avgSongSeconds: number;
    coupleReservedCount: number;
  };
  totalComingPeople: number;
}) {
  const [state, formAction, pending] = useActionState(updateEventPart, initialState);
  const canEdit = useCanEdit();
  const [duration, setDuration] = useState(part.durationMinutes);
  const [avgSeconds, setAvgSeconds] = useState(part.avgSongSeconds);
  const [coupleCount, setCoupleCount] = useState(part.coupleReservedCount);

  const totalSlots = computeTotalSlots(duration, avgSeconds);
  const perPersonQuota = computePerPersonQuota(totalSlots, coupleCount, totalComingPeople);

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <input type="hidden" name="partId" value={part.id} />
      <div>
        <label className="mb-1 block text-sm font-medium text-ink">שם החלק</label>
        <input
          name="label"
          defaultValue={part.label}
          required
          disabled={!canEdit}
          className="w-full rounded-xl border border-zinc-200 p-2 disabled:opacity-60"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">משך בדקות</label>
          <input
            name="durationMinutes"
            type="number"
            min={1}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value) || 0)}
            required
            disabled={!canEdit}
            className="ltr-field w-full rounded-xl border border-zinc-200 p-2 disabled:opacity-60"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">אורך שיר ממוצע (שניות)</label>
          <input
            name="avgSongSeconds"
            type="number"
            min={30}
            value={avgSeconds}
            onChange={(e) => setAvgSeconds(Number(e.target.value) || 0)}
            required
            disabled={!canEdit}
            className="ltr-field w-full rounded-xl border border-zinc-200 p-2 disabled:opacity-60"
          />
          <p className="mt-1 text-xs text-ink-muted">המלצה: 210 (3:30 דקות)</p>
        </div>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-ink">שירים שלנו</label>
        <input
          name="coupleReservedCount"
          type="number"
          min={0}
          value={coupleCount}
          onChange={(e) => setCoupleCount(Number(e.target.value) || 0)}
          required
          disabled={!canEdit}
          className="ltr-field w-full rounded-xl border border-zinc-200 p-2 disabled:opacity-60"
        />
      </div>

      <div className="rounded-xl bg-gold-50 p-3 text-sm text-ink">
        סה&quot;כ {totalSlots} שירים מתוכננים לחלק הזה. אחרי {coupleCount} שירים שלכם, נשאר{" "}
        {totalComingPeople === 0 ? (
          <span>— (עדיין אין אף אחד שמסומן כמגיע)</span>
        ) : (
          <>
            <strong>{perPersonQuota}</strong> שירים לכל איש, מתוך {totalComingPeople} אנשים שמסומנים כמגיעים
            כרגע.
          </>
        )}
      </div>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.success && <p className="text-sm text-sage-700">נשמר ✓</p>}

      {canEdit && (
        <button
          type="submit"
          disabled={pending}
          className="self-start rounded-full bg-gold-400 px-5 py-2 font-semibold text-ink disabled:opacity-50"
        >
          {pending ? "שומר…" : "שמירה"}
        </button>
      )}
    </form>
  );
}
