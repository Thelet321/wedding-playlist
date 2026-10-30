"use client";

import { useState, useTransition } from "react";
import { deleteGuest, markReminderSentAction } from "./actions";
import { buildRsvpMessage, buildWhatsAppUrl, normalizeIsraeliPhone } from "@/lib/whatsapp";

type RsvpStatus = "PENDING" | "COMING" | "MAYBE" | "NOT_COMING";

const STATUS_BADGE: Record<RsvpStatus, { label: string; className: string }> = {
  PENDING: { label: "לא ענה", className: "bg-zinc-100 text-ink-muted" },
  COMING: { label: "מגיע/ה", className: "bg-green-100 text-green-700" },
  MAYBE: { label: "אולי", className: "bg-amber-100 text-amber-700" },
  NOT_COMING: { label: "לא מגיע/ה", className: "bg-blush-100 text-blush-600" },
};

export function GuestRow({
  guest,
  pickSummary,
}: {
  guest: {
    id: string;
    name: string;
    phone: string | null;
    token: string;
    rsvpStatus: RsvpStatus;
    lastReminderSentAt: Date | null;
  };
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

  const normalizedPhone = guest.phone ? normalizeIsraeliPhone(guest.phone) : null;
  const badge = STATUS_BADGE[guest.rsvpStatus];
  const needsAnswer = guest.rsvpStatus === "PENDING" || guest.rsvpStatus === "MAYBE";

  function sendWhatsApp() {
    if (!normalizedPhone) return;
    const message = buildRsvpMessage(guest.name, link, !!guest.lastReminderSentAt);
    window.open(buildWhatsAppUrl(normalizedPhone, message), "_blank");
    startTransition(() => markReminderSentAction(guest.id));
  }

  return (
    <tr className="border-b border-gold-100">
      <td className="py-2 pe-3 font-medium text-ink">{guest.name}</td>
      <td className="py-2 pe-3 text-ink-muted">{guest.phone ?? "—"}</td>
      <td className="py-2 pe-3">
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge.className}`}>{badge.label}</span>
      </td>
      <td className="py-2 pe-3 text-ink-muted">{pickSummary}</td>
      <td className="py-2 pe-3">
        {needsAnswer && normalizedPhone && (
          <button type="button" onClick={sendWhatsApp} className="text-sm text-green-700 underline">
            {guest.lastReminderSentAt ? "שליחת תזכורת" : "שליחת הזמנה"} 💬
          </button>
        )}
        {needsAnswer && !normalizedPhone && <span className="text-xs text-ink-muted">אין טלפון תקין</span>}
      </td>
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
