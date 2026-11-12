"use client";

import { useState } from "react";
import { tagColorClass } from "@/lib/groupLabels";
import type { TagSummaryRow } from "@/lib/people";

export function TagSummary({ rows }: { rows: TagSummaryRow[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3 rounded-xl border border-gold-100 p-3">
      <button type="button" onClick={() => setOpen((v) => !v)} className="text-sm font-medium text-gold-600 underline">
        {open ? "סגירת סיכום לפי תווית" : "סיכום לפי תווית (כמה מגיעים מכל תווית)"}
      </button>
      {open && (
        <table className="mt-3 w-full text-start text-sm">
          <thead>
            <tr className="border-b border-gold-200 text-ink-muted">
              <th className="py-1 pe-3 text-start">תווית</th>
              <th className="py-1 pe-3 text-start" title="המספר בסוגריים הוא ילדים">
                מוזמנים (+ילדים)
              </th>
              <th className="py-1 text-start" title="המספר בסוגריים הוא ילדים">
                מגיעים (+ילדים)
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.tagId ?? "none"} className="border-b border-gold-100">
                <td className="py-1 pe-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      row.colorIndex !== null ? tagColorClass(row.colorIndex) : "bg-zinc-100 text-ink-muted"
                    }`}
                  >
                    {row.tagName}
                  </span>
                </td>
                <td className="py-1 pe-3 text-ink">
                  {row.invitedPeople}
                  {row.invitedChildren > 0 && <span className="text-ink-muted"> (+{row.invitedChildren})</span>}
                </td>
                <td className="py-1 text-ink">
                  {row.comingPeople}
                  {row.comingChildren > 0 && <span className="text-ink-muted"> (+{row.comingChildren})</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
