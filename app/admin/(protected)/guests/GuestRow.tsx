"use client";

import { useState, useTransition } from "react";
import { deleteGuest } from "./actions";

export function GuestRow({
  guest,
  pickSummary,
}: {
  guest: { id: string; name: string; phone: string | null; token: string };
  pickSummary: string;
}) {
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();
  const link = typeof window !== "undefined" ? `${window.location.origin}/g/${guest.token}` : `/g/${guest.token}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API can fail (no permission, insecure context) — the link
      // text is still visible for manual copy, so this is just best effort.
    }
  }

  return (
    <tr className="border-b border-gold-100">
      <td className="py-2 pe-3 font-medium text-ink">{guest.name}</td>
      <td className="py-2 pe-3 text-ink-muted">{guest.phone ?? "—"}</td>
      <td className="py-2 pe-3 text-ink-muted">{pickSummary}</td>
      <td className="py-2 pe-3">
        <button type="button" onClick={copyLink} className="text-sm text-gold-600 underline">
          {copied ? "הועתק ✓" : "העתקת לינק"}
        </button>
      </td>
      <td className="py-2">
        <button
          type="button"
          disabled={isPending}
          onClick={() => {
            if (confirm(`למחוק את ${guest.name}? השירים ששמר/ה ישתפררו לבחירה מחדש.`)) {
              startTransition(() => deleteGuest(guest.id));
            }
          }}
          className="text-sm text-blush-500 underline disabled:opacity-50"
        >
          הסרה
        </button>
      </td>
    </tr>
  );
}
