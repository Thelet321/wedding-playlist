"use client";

import { useState, useTransition } from "react";
import { useCanEdit } from "@/components/EditPermission";
import { GroupRow, type GroupTag, type Person } from "./GroupRow";
import { TagManager } from "./TagManager";
import { TagSummary } from "./TagSummary";
import { mergeGroupsAction } from "./actions";
import type { TagSummaryRow } from "@/lib/people";

interface Group {
  id: string;
  childrenCount: number;
  tag: GroupTag | null;
  people: Person[];
}

type SortKey = "name" | "tag" | "coming";

export function GuestsTable({
  groups,
  allTags,
  tagSummary,
  registrationOpen,
  perPersonQuota,
}: {
  groups: Group[];
  allTags: GroupTag[];
  tagSummary: TagSummaryRow[];
  registrationOpen: boolean;
  perPersonQuota: number | null;
}) {
  const canEdit = useCanEdit();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [newHeadId, setNewHeadId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("name");

  function headOf(group: Group) {
    return group.people.find((p) => p.role === "HEAD")!;
  }

  const visibleGroups = groups
    .filter((group) => {
      if (tagFilter && group.tag?.id !== tagFilter) return false;
      const term = search.trim().toLowerCase();
      if (!term) return true;
      return group.people.some(
        (p) => p.name.toLowerCase().includes(term) || (p.phone ?? "").toLowerCase().includes(term),
      );
    })
    .sort((a, b) => {
      if (sortBy === "tag") return (a.tag?.name ?? "").localeCompare(b.tag?.name ?? "", "he");
      if (sortBy === "coming") {
        const comingCount = (g: Group) => g.people.filter((p) => p.comingStatus === "COMING").length;
        return comingCount(b) - comingCount(a);
      }
      return headOf(a).name.localeCompare(headOf(b).name, "he");
    });

  // Selects every currently filtered/visible group at once — with a tag
  // filter applied, this is "select this whole tag," and the selection bar
  // below already shows the resulting people/children count.
  function selectAllVisible() {
    setSelected(new Set(visibleGroups.map((g) => g.id)));
    setError(null);
  }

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
  const selectedPeopleCount = selectedGroups.reduce((sum, g) => sum + g.people.length, 0);
  const selectedChildrenCount = selectedGroups.reduce((sum, g) => sum + g.childrenCount, 0);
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
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="חיפוש לפי שם או טלפון"
          className="w-56 rounded-xl border border-zinc-200 p-1.5 text-sm"
        />
        <select
          value={tagFilter}
          onChange={(e) => setTagFilter(e.target.value)}
          className="rounded-xl border border-zinc-200 p-1.5 text-sm"
        >
          <option value="">כל התוויות</option>
          {allTags.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          className="rounded-xl border border-zinc-200 p-1.5 text-sm"
        >
          <option value="name">מיון לפי שם</option>
          <option value="tag">מיון לפי תווית</option>
          <option value="coming">מיון לפי מגיעים</option>
        </select>
        {canEdit && (
          <button type="button" onClick={selectAllVisible} className="text-sm text-gold-600 underline">
            בחירת כל {tagFilter || search ? "המסוננים" : "הקבוצות"} ({visibleGroups.length})
          </button>
        )}
        {(search || tagFilter) && (
          <span className="text-sm text-ink-muted">
            {visibleGroups.length}/{groups.length} קבוצות
          </span>
        )}
      </div>
      {canEdit && selected.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-gold-50 p-3">
          <span className="text-sm font-medium text-ink">
            {selected.size} קבוצות נבחרו · {selectedPeopleCount} אנשים
            {selectedChildrenCount > 0 && ` · ${selectedChildrenCount} ילדים`}
          </span>
          {selected.size >= 2 && (
            <>
              <span className="text-sm text-ink-muted">מיזוג לקבוצה אחת — ראש הקבוצה המאוחדת:</span>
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
            </>
          )}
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
          {visibleGroups.map((group) => (
            <GroupRow
              key={group.id}
              group={group}
              allTags={allTags}
              registrationOpen={registrationOpen}
              perPersonQuota={perPersonQuota}
              selected={selected.has(group.id)}
              onToggleSelected={() => toggle(group.id)}
            />
          ))}
        </tbody>
      </table>
      <TagManager tags={allTags} />
      <TagSummary rows={tagSummary} />
    </div>
  );
}
