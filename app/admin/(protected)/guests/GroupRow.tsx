"use client";

import { useState, useTransition } from "react";
import { deleteGroup, markReminderSentAction, removeMemberAction } from "./actions";
import { buildRsvpMessage, buildSongsOpenMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { toWhatsAppPhone } from "@/lib/phone";

interface Person {
  id: string;
  name: string;
  phone: string | null;
  role: "HEAD" | "MEMBER";
  comingStatus: "COMING" | "NOT_COMING";
  addedBy: "ADMIN" | "HEAD";
  lastReminderSentAt: Date | null;
  token: string;
  pickCount: number;
}

export function GroupRow({
  group,
  registrationOpen,
  perPersonQuota,
}: {
  group: { id: string; familyName: string | null; people: Person[] };
  registrationOpen: boolean;
  perPersonQuota: number | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const head = group.people.find((p) => p.role === "HEAD")!;
  const members = group.people.filter((p) => p.role === "MEMBER");
  const comingCount = group.people.filter((p) => p.comingStatus === "COMING").length;
  const addedByHeadCount = members.filter((m) => m.addedBy === "HEAD").length;
  const totalPicks = group.people.reduce((sum, p) => sum + p.pickCount, 0);

  const groupLabel = group.familyName ?? (comingCount > 1 ? `${head.name} +${comingCount - 1}` : head.name);

  function linkFor(token: string) {
    return typeof window !== "undefined" ? `${window.location.origin}/g/${token}` : `/g/${token}`;
  }

  async function copyLink(personId: string, token: string) {
    try {
      await navigator.clipboard.writeText(linkFor(token));
      setCopiedId(personId);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard API can fail — best effort only.
    }
  }

  function sendWhatsApp() {
    const whatsAppPhone = head.phone ? toWhatsAppPhone(head.phone) : null;
    if (!whatsAppPhone) return;
    const message = registrationOpen
      ? buildRsvpMessage(head.name, linkFor(head.token), !!head.lastReminderSentAt)
      : buildSongsOpenMessage(head.name, linkFor(head.token));
    window.open(buildWhatsAppUrl(whatsAppPhone, message), "_blank");
    startTransition(() => markReminderSentAction(head.id));
  }

  const headWhatsAppPhone = head.phone ? toWhatsAppPhone(head.phone) : null;

  return (
    <>
      <tr className="border-b border-gold-100">
        <td className="py-2 pe-3 font-medium text-ink">
          <button type="button" onClick={() => setExpanded((v) => !v)} className="me-1 text-ink-muted" aria-label="הצג/הסתר פרטים">
            {expanded ? "▾" : "▸"}
          </button>
          {groupLabel}
          {addedByHeadCount > 0 && (
            <span className="ms-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">
              {addedByHeadCount} נוספו ע&quot;י המשפחה
            </span>
          )}
        </td>
        <td className="py-2 pe-3 text-ink-muted">{head.phone ?? "—"}</td>
        <td className="py-2 pe-3 text-ink-muted">
          {comingCount}/{group.people.length} מגיעים
        </td>
        <td className="py-2 pe-3 text-ink-muted">{totalPicks} שירים נבחרו</td>
        <td className="py-2 pe-3">
          {headWhatsAppPhone && (
            <button type="button" onClick={sendWhatsApp} className="text-sm text-green-700 underline">
              {registrationOpen ? (head.lastReminderSentAt ? "שליחת תזכורת" : "שליחת הזמנה") : "הודעה לבחירת שירים"} 💬
            </button>
          )}
        </td>
        <td className="py-2 pe-3">
          <button type="button" onClick={() => copyLink(head.id, head.token)} className="text-sm text-gold-600 underline">
            {copiedId === head.id ? "הועתק ✓" : "העתקת לינק"}
          </button>
        </td>
        <td className="py-2">
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              if (confirm(`למחוק את כל הקבוצה של ${head.name}? השירים שנשמרו ישתפררו לבחירה מחדש.`)) {
                startTransition(() => deleteGroup(group.id));
              }
            }}
            className="text-sm text-blush-500 underline disabled:opacity-50"
          >
            הסרה
          </button>
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-gold-100 bg-gold-50/50">
          <td colSpan={7} className="px-4 py-2">
            <ul className="space-y-2 text-sm">
              {[head, ...members].map((person) => (
                <li key={person.id} className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-ink">{person.name}</span>
                  {person.role === "HEAD" && <span className="text-xs text-ink-muted">(ראש הקבוצה)</span>}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      person.comingStatus === "COMING" ? "bg-green-100 text-green-700" : "bg-blush-100 text-blush-600"
                    }`}
                  >
                    {person.comingStatus === "COMING" ? "מגיע/ה" : "לא מגיע/ה"}
                  </span>
                  {person.addedBy === "HEAD" && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">נוסף ע&quot;י המשפחה</span>
                  )}
                  {!registrationOpen && person.comingStatus === "COMING" && (
                    <span className="text-xs text-ink-muted">
                      {person.pickCount}/{perPersonQuota ?? 0} שירים
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => copyLink(person.id, person.token)}
                    className="text-xs text-gold-600 underline"
                  >
                    {copiedId === person.id ? "הועתק ✓" : "העתקת לינק אישי"}
                  </button>
                  {person.role === "MEMBER" && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => startTransition(() => removeMemberAction(person.id))}
                      className="text-xs text-blush-500 underline disabled:opacity-50"
                    >
                      הסרה
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </td>
        </tr>
      )}
    </>
  );
}
