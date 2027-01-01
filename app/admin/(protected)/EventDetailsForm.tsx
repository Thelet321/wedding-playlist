"use client";

import { useActionState } from "react";
import { useCanEdit } from "@/components/EditPermission";
import { updateEventDetailsAction, type EventDetailsState } from "./actions";

const initialState: EventDetailsState = {};

export function EventDetailsForm({
  weddingDate,
  weddingTime,
  venueName,
  venueAddress,
}: {
  weddingDate: string | null;
  weddingTime: string | null;
  venueName: string | null;
  venueAddress: string | null;
}) {
  const [state, formAction, pending] = useActionState(updateEventDetailsAction, initialState);
  const canEdit = useCanEdit();

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="font-bold text-ink">פרטי האירוע (מוצג באתר הראשי)</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">תאריך</label>
          <input
            name="weddingDate"
            type="date"
            defaultValue={weddingDate ?? ""}
            disabled={!canEdit}
            className="ltr-field w-full rounded-xl border border-zinc-200 p-2 disabled:opacity-60"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">שעה</label>
          <input
            name="weddingTime"
            type="time"
            defaultValue={weddingTime ?? ""}
            disabled={!canEdit}
            className="ltr-field w-full rounded-xl border border-zinc-200 p-2 disabled:opacity-60"
          />
        </div>
        <div className="col-span-2">
          <label className="mb-1 block text-sm font-medium text-ink">שם האולם/מקום</label>
          <input
            name="venueName"
            defaultValue={venueName ?? ""}
            disabled={!canEdit}
            placeholder="אולמי..."
            className="w-full rounded-xl border border-zinc-200 p-2 disabled:opacity-60"
          />
        </div>
        <div className="col-span-2 sm:col-span-4">
          <label className="mb-1 block text-sm font-medium text-ink">כתובת</label>
          <input
            name="venueAddress"
            defaultValue={venueAddress ?? ""}
            disabled={!canEdit}
            placeholder="רחוב, עיר"
            className="w-full rounded-xl border border-zinc-200 p-2 disabled:opacity-60"
          />
        </div>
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
