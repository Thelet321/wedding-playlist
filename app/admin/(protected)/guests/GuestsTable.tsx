"use client";

import { useState, useTransition } from "react";
import { GroupRow, type GroupTag, type Person } from "./GroupRow";
import { mergeGroupsAction } from "./actions";

interface Group {
  id: string;
  childrenCount: number;
  tag: GroupTag | null;
  people: Person[];
}

export function GuestsTable({
  groups,
  allTags,
  registrationOpen,
  perPersonQuota,
}: {
  groups: Group[];
  allTags: GroupTag[];
  registrationOpen: boolean;
  perPersonQuota: number | null;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [newHeadId, setNewHeadId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function toggle(groupId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
    setNewHeadId("");
    setError(null);
  }

  const selectedGroups = groups.filter((g) => selected.has(g.id));
  // The new head can only be one of the selected groups' own heads — not an
  // arbitrary member — so whoever ends up in charge already had a link and
  // phone on file.
  const candidateHeads = selectedGroups
    .map((g) => g.people.find((p) => p.role === "HEAD"))
    .filter((p): p is Person => p !== undefined);

  function handleMerge() {
    if (!newHeadId) {
      setError("יש לבחור מי יהיה ראש הקבוצה המאוחדת");
      return;
    }
    startTransition(async () => {
      const result = await mergeGroupsAction(Array.from(selected), newHeadId);
      if (result.error) {
        setError(result.error);
      } else {
        setSelected(new Set());
        setNewHeadId("");
        setError(null);
      }
    });
  }

  return (
    <div className="overflow-x-auto rounded-2xl bg-white p-4 shadow-sm">
      {selected.size >= 2 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-gold-50 p-3">
          <span className="text-sm font-medium text-ink">מיזוג {selected.size} קבוצות — ראש הקבוצה המאוחדת:</span>
          <select
            value={newHeadId}
            onChange={(e) => setNewHeadId(e.target.value)}
            className="rounded-xl border border-zinc-200 p-1.5 text-sm"
          >
            <option value="">בחירה…</option>
            {candidateHeads.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={isPending}
            onClick={handleMerge}
            className="rounded-full bg-gold-400 px-4 py-1.5 text-sm font-semibold text-ink disabled:opacity-50"
          >
            מיזוג
          </button>
          <button
            type="button"
            onClick={() => {
              setSelected(new Set());
              setError(null);
            }}
            className="text-sm text-ink-muted underline"
          >
            ביטול
          </button>
          {error && <span className="text-sm text-red-600">{error}</span>}
        </div>
      )}
      <table className="w-full text-start text-sm">
        <thead>
          <tr className="border-b border-gold-200 text-ink-muted">
            <th className="py-2 pe-3 text-start"></th>
            <th className="py-2 pe-3 text-start">קבוצה</th>
            <th className="py-2 pe-3 text-start">טלפון ראש המשפחה</th>
            <th className="py-2 pe-3 text-start">הגעה</th>
            <th className="py-2 pe-3 text-start">בחירות</th>
            <th className="py-2 pe-3 text-start">הזמנה</th>
            <th className="py-2 pe-3 text-start">לינק</th>
            <th className="py-2 pe-3 text-start"></th>
            <th className="py-2 text-start"></th>
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => (
            <GroupRow
              key={group.id}
              group={group}
              registrationOpen={registrationOpen}
              perPersonQuota={perPersonQuota}
              selected={selected.has(group.id)}
              onToggleSelected={() => toggle(group.id)}
            />
          ))}
        </tbody>
      </table>
      {/* Shared by every row's tag input (see GroupRow) — an <option> list
          an <input list="..."> can reference regardless of DOM position,
          so this only needs to exist once, not once per row. */}
      <datalist id="group-tag-options">
        {allTags.map((t) => (
          <option key={t.id} value={t.name} />
        ))}
      </datalist>
    </div>
  );
}
