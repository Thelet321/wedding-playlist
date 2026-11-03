"use client";

import { useState, useTransition } from "react";
import {
  addGroupMembersAction,
  deleteGroup,
  markReminderSentAction,
  removeMemberAction,
  replaceHeadAction,
  updatePersonPhoneAction,
} from "./actions";
import { buildRsvpMessage, buildSongsOpenMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { toWhatsAppPhone } from "@/lib/phone";

const STATUS_BADGE: Record<"PENDING" | "COMING" | "NOT_COMING", { label: string; className: string }> = {
  PENDING: { label: "טרם ענה/תה", className: "bg-amber-100 text-amber-700" },
  COMING: { label: "מגיע/ה", className: "bg-green-100 text-green-700" },
  NOT_COMING: { label: "לא מגיע/ה", className: "bg-blush-100 text-blush-600" },
};

interface Person {
  id: string;
  name: string;
  phone: string | null;
  role: "HEAD" | "MEMBER";
  comingStatus: "PENDING" | "COMING" | "NOT_COMING";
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
  const [editingPhone, setEditingPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [editingMembers, setEditingMembers] = useState(false);
  const [newMemberNames, setNewMemberNames] = useState("");
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const head = group.people.find((p) => p.role === "HEAD")!;
  const members = group.people.filter((p) => p.role === "MEMBER");
  const comingCount = group.people.filter((p) => p.comingStatus === "COMING").length;
  const pendingCount = group.people.filter((p) => p.comingStatus === "PENDING").length;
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

  function handleReplaceHead() {
    if (members.length === 0) {
      alert(`אין בן משפחה אחר לקבוצה של ${head.name} — כדי להסיר, מחקו את כל הקבוצה.`);
      return;
    }
    if (!confirm(`${head.name} יוסר/תוסר כראש/ת הקבוצה ויסומן/תסומן כלא מגיע/ה. בן משפחה אחר יהפוך לראש/ת החדש/ה. להמשיך?`)) {
      return;
    }
    startTransition(async () => {
      const result = await replaceHeadAction(group.id);
      if (!result.ok) {
        setActionMessage("אין בן משפחה אחר להפוך לראש — צריך למחוק את כל הקבוצה.");
      } else {
        setActionMessage(null);
        setExpanded(true);
      }
    });
  }

  function handleSavePhone() {
    startTransition(async () => {
      const result = await updatePersonPhoneAction(head.id, phoneInput);
      if (result.error) {
        setActionMessage(result.error);
      } else {
        setActionMessage(null);
        setEditingPhone(false);
      }
    });
  }

  function handleAddMembers() {
    startTransition(async () => {
      const result = await addGroupMembersAction(group.id, newMemberNames);
      if (result.error) {
        setActionMessage(result.error);
      } else {
        setActionMessage(null);
        setNewMemberNames("");
        setEditingMembers(false);
      }
    });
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
        <td className="py-2 pe-3 text-ink-muted">
          {editingPhone ? (
            <span className="flex items-center gap-1">
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="050-1234567"
                className="ltr-field w-28 rounded border border-zinc-200 p-1 text-xs"
              />
              <button type="button" onClick={handleSavePhone} className="text-xs text-gold-600 underline">
                שמירה
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                setPhoneInput(head.phone ?? "");
                setEditingPhone(true);
              }}
              className="underline decoration-dotted"
            >
              {head.phone ?? "הוספת טלפון"}
            </button>
          )}
        </td>
        <td className="py-2 pe-3 text-ink-muted">
          {comingCount}/{group.people.length} מגיעים{pendingCount > 0 && ` · ${pendingCount} טרם ענו`}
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
                  {person.role === "HEAD" && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={handleReplaceHead}
                      className="text-xs text-blush-500 underline disabled:opacity-50"
                    >
                      לא מגיע/ה — החלפת ראש הקבוצה
                    </button>
                  )}
                  <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_BADGE[person.comingStatus].className}`}>
                    {STATUS_BADGE[person.comingStatus].label}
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

            {editingMembers ? (
              <div className="mt-3 flex flex-col gap-2">
                <label className="text-xs font-medium text-ink">שמות נוספים (שורה לכל שם)</label>
                <textarea
                  value={newMemberNames}
                  onChange={(e) => setNewMemberNames(e.target.value)}
                  rows={3}
                  className="w-64 rounded-xl border border-zinc-200 p-2 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleAddMembers}
                    className="rounded-full bg-gold-400 px-4 py-1.5 text-xs font-semibold text-ink disabled:opacity-50"
                  >
                    הוספה
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingMembers(false)}
                    className="text-xs text-ink-muted underline"
                  >
                    ביטול
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditingMembers(true)}
                className="mt-3 text-sm text-gold-600 underline"
              >
                עריכה — הוספת עוד בני משפחה
              </button>
            )}

            {actionMessage && <p className="mt-2 text-sm text-red-600">{actionMessage}</p>}
          </td>
        </tr>
      )}
    </>
  );
}
