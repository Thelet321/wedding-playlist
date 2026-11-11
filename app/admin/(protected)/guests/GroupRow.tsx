"use client";

import { useState, useTransition } from "react";
import {
  addGroupMembersAction,
  createGroupTagAction,
  deleteGroup,
  markReminderSentAction,
  removeMemberAction,
  renameGroupTagAction,
  replaceHeadAction,
  updateGroupChildrenAction,
  updatePersonPhoneAction,
} from "./actions";
import { buildRsvpMessage, buildSongsOpenMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { toWhatsAppPhone } from "@/lib/phone";
import { tagColorClass } from "@/lib/groupLabels";

const STATUS_BADGE: Record<"PENDING" | "COMING" | "NOT_COMING", { label: string; className: string }> = {
  PENDING: { label: "טרם ענה/תה", className: "bg-amber-100 text-amber-700" },
  COMING: { label: "מגיע/ה", className: "bg-sage-100 text-sage-700" },
  NOT_COMING: { label: "לא מגיע/ה", className: "bg-blush-100 text-blush-600" },
};

export interface Person {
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

export interface GroupTag {
  id: string;
  name: string;
  colorIndex: number;
}

export function GroupRow({
  group,
  registrationOpen,
  perPersonQuota,
  selected,
  onToggleSelected,
}: {
  group: { id: string; childrenCount: number; tag: GroupTag | null; people: Person[] };
  registrationOpen: boolean;
  perPersonQuota: number | null;
  selected: boolean;
  onToggleSelected: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingPhoneFor, setEditingPhoneFor] = useState<string | null>(null);
  const [phoneInput, setPhoneInput] = useState("");
  const [editingMembers, setEditingMembers] = useState(false);
  const [newMemberNames, setNewMemberNames] = useState("");
  const [childrenInput, setChildrenInput] = useState(String(group.childrenCount));
  const [editingTag, setEditingTag] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [renamingTag, setRenamingTag] = useState(false);
  const [tagRenameInput, setTagRenameInput] = useState("");
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const head = group.people.find((p) => p.role === "HEAD")!;
  const members = group.people.filter((p) => p.role === "MEMBER");
  const comingCount = group.people.filter((p) => p.comingStatus === "COMING").length;
  const pendingCount = group.people.filter((p) => p.comingStatus === "PENDING").length;
  const addedByHeadCount = members.filter((m) => m.addedBy === "HEAD").length;
  const totalPicks = group.people.reduce((sum, p) => sum + p.pickCount, 0);

  // The head's own full name, not a derived surname — easiest to recognize
  // in a table scanned by eye.
  const groupLabel = head.name;
  // Inside the expanded member list everyone else goes by first name only
  // (that's what gets typed in for them), so the head matches rather than
  // standing out with a surname — the full name already shows up top.
  const headFirstName = head.name.trim().split(/\s+/)[0];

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

  // Heads get the RSVP-ask/reminder message while registration is open, and
  // everyone (head or member) gets the "pick your songs" message once it's
  // closed — a member's link is only ever useful in that second phase.
  function sendWhatsApp(person: Person) {
    const whatsAppPhone = person.phone ? toWhatsAppPhone(person.phone) : null;
    if (!whatsAppPhone) return;
    const message =
      registrationOpen && person.role === "HEAD"
        ? buildRsvpMessage(person.name, linkFor(person.token), !!person.lastReminderSentAt)
        : buildSongsOpenMessage(person.name, linkFor(person.token));
    window.open(buildWhatsAppUrl(whatsAppPhone, message), "_blank");
    startTransition(() => markReminderSentAction(person.id));
  }

  function handleReplaceHead() {
    startTransition(async () => {
      const result = await replaceHeadAction(group.id);
      if (!result.ok) {
        setActionMessage("אין בן משפחה אחר להפוך לראש — צריך למחוק את כל הקבוצה.");
      } else {
        setActionMessage(null);
      }
    });
  }

  function handleSavePhone(personId: string) {
    startTransition(async () => {
      const result = await updatePersonPhoneAction(personId, phoneInput);
      if (result.error) {
        setActionMessage(result.error);
      } else {
        setActionMessage(null);
        setEditingPhoneFor(null);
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

  function handleSaveChildren() {
    const count = Number(childrenInput);
    startTransition(async () => {
      const result = await updateGroupChildrenAction(group.id, Number.isFinite(count) ? count : 0);
      if (result.error) {
        setActionMessage(result.error);
      } else {
        setActionMessage(null);
      }
    });
  }

  function handleSaveTag() {
    const name = tagInput.trim();
    if (!name) {
      setEditingTag(false);
      return;
    }
    startTransition(async () => {
      const result = await createGroupTagAction(group.id, name);
      if (result.error) {
        setActionMessage(result.error);
      } else {
        setActionMessage(null);
        setEditingTag(false);
      }
    });
  }

  function handleRenameTag() {
    if (!group.tag) return;
    const name = tagRenameInput.trim();
    if (!name) {
      setRenamingTag(false);
      return;
    }
    startTransition(async () => {
      const result = await renameGroupTagAction(group.tag!.id, name);
      if (result.error) {
        setActionMessage(result.error);
      } else {
        setActionMessage(null);
        setRenamingTag(false);
      }
    });
  }

  function onEnterSave(save: () => void) {
    return (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        save();
      }
    };
  }

  const headWhatsAppPhone = head.phone ? toWhatsAppPhone(head.phone) : null;

  return (
    <>
      <tr className="border-b border-gold-100">
        <td className="py-2 pe-3">
          <input type="checkbox" checked={selected} onChange={onToggleSelected} aria-label={`בחירת ${head.name} למיזוג`} />
        </td>
        <td className="py-2 pe-3 font-medium text-ink">
          <button type="button" onClick={() => setExpanded((v) => !v)} className="me-1 text-ink-muted" aria-label="הצג/הסתר פרטים">
            {expanded ? "▾" : "▸"}
          </button>
          {groupLabel}
          {editingTag ? (
            <span className="ms-1 inline-flex items-center gap-1">
              <input
                autoFocus
                list="group-tag-options"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={onEnterSave(handleSaveTag)}
                onBlur={handleSaveTag}
                placeholder="שם תווית"
                className="w-28 rounded-full border border-zinc-200 px-2 py-0.5 text-xs"
              />
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                setTagInput(group.tag?.name ?? "");
                setEditingTag(true);
              }}
              className={`ms-1 rounded-full px-2 py-0.5 text-xs ${
                group.tag ? tagColorClass(group.tag.colorIndex) : "bg-zinc-100 text-ink-muted"
              }`}
            >
              {group.tag?.name ?? "+ תווית"}
            </button>
          )}
          {group.tag && !editingTag && (
            <button
              type="button"
              onClick={() => {
                setTagRenameInput(group.tag!.name);
                setRenamingTag(true);
              }}
              className="ms-1 text-xs text-ink-muted underline decoration-dotted"
              title="שינוי שם התווית בכל מקום שהיא מופיעה"
            >
              ✎
            </button>
          )}
          {renamingTag && (
            <span className="ms-1 inline-flex items-center gap-1">
              <input
                autoFocus
                value={tagRenameInput}
                onChange={(e) => setTagRenameInput(e.target.value)}
                onKeyDown={onEnterSave(handleRenameTag)}
                onBlur={handleRenameTag}
                className="w-28 rounded-full border border-zinc-200 px-2 py-0.5 text-xs"
              />
            </span>
          )}
          {addedByHeadCount > 0 && (
            <span className="ms-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">
              {addedByHeadCount} נוספו ע&quot;י המשפחה
            </span>
          )}
        </td>
        <td className="py-2 pe-3 text-ink-muted">
          {editingPhoneFor === head.id ? (
            <span className="flex items-center gap-1">
              <input
                autoFocus
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                onKeyDown={onEnterSave(() => handleSavePhone(head.id))}
                placeholder="050-1234567"
                className="ltr-field w-28 rounded border border-zinc-200 p-1 text-xs"
              />
              <button type="button" onClick={() => handleSavePhone(head.id)} className="text-xs text-gold-600 underline">
                שמירה
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                setPhoneInput(head.phone ?? "");
                setEditingPhoneFor(head.id);
              }}
              className="underline decoration-dotted"
            >
              {head.phone ?? "הוספת טלפון"}
            </button>
          )}
        </td>
        <td className="py-2 pe-3 text-ink-muted">
          {comingCount}/{group.people.length} מגיעים{pendingCount > 0 && ` · ${pendingCount} טרם ענו`}
          {group.childrenCount > 0 && ` · ${group.childrenCount} ילדים`}
        </td>
        <td className="py-2 pe-3 text-ink-muted">{totalPicks} שירים נבחרו</td>
        <td className="py-2 pe-3">
          {headWhatsAppPhone && (
            <button type="button" onClick={() => sendWhatsApp(head)} className="text-sm text-sage-700 underline">
              {registrationOpen ? (head.lastReminderSentAt ? "שליחת תזכורת" : "שליחת הזמנה") : "הודעה לבחירת שירים"} 💬
            </button>
          )}
        </td>
        <td className="py-2 pe-3">
          <button type="button" onClick={() => copyLink(head.id, head.token)} className="text-sm text-gold-600 underline">
            {copiedId === head.id ? "הועתק ✓" : "העתקת לינק"}
          </button>
        </td>
        <td className="py-2 pe-3">
          <button
            type="button"
            onClick={() => {
              setExpanded(true);
              setChildrenInput(String(group.childrenCount));
              setEditingMembers((v) => !v);
            }}
            className="text-sm text-gold-600 underline"
          >
            עריכה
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
          <td colSpan={9} className="px-4 py-2">
            {group.tag && (
              <span className={`mb-2 inline-block rounded-full px-2 py-0.5 text-xs ${tagColorClass(group.tag.colorIndex)}`}>
                {group.tag.name}
              </span>
            )}
            <ul className="space-y-2 text-sm">
              {[head, ...members].map((person) => {
                const personWhatsAppPhone = person.phone ? toWhatsAppPhone(person.phone) : null;
                return (
                  <li key={person.id} className="flex flex-wrap items-center gap-2">
                    <span className={`text-ink ${person.role === "HEAD" ? "font-bold" : "font-medium"}`}>
                      {person.role === "HEAD" ? headFirstName : person.name}
                    </span>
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
                    {person.role === "MEMBER" &&
                      (editingPhoneFor === person.id ? (
                        <span className="flex items-center gap-1">
                          <input
                            autoFocus
                            type="tel"
                            value={phoneInput}
                            onChange={(e) => setPhoneInput(e.target.value)}
                            onKeyDown={onEnterSave(() => handleSavePhone(person.id))}
                            placeholder="050-1234567"
                            className="ltr-field w-28 rounded border border-zinc-200 p-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleSavePhone(person.id)}
                            className="text-xs text-gold-600 underline"
                          >
                            שמירה
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setPhoneInput(person.phone ?? "");
                            setEditingPhoneFor(person.id);
                          }}
                          className="text-xs text-ink-muted underline decoration-dotted"
                        >
                          {person.phone ?? "הוספת טלפון"}
                        </button>
                      ))}
                    {personWhatsAppPhone && (!registrationOpen || person.role === "HEAD") && person.comingStatus !== "NOT_COMING" && (
                      <button
                        type="button"
                        onClick={() => sendWhatsApp(person)}
                        className="text-xs text-sage-700 underline"
                      >
                        שליחה בוואטסאפ 💬
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copyLink(person.id, person.token)}
                      className="text-xs text-gold-600 underline"
                    >
                      {copiedId === person.id ? "הועתק ✓" : "העתקת לינק"}
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        person.role === "HEAD" ? handleReplaceHead() : startTransition(() => removeMemberAction(person.id))
                      }
                      className="text-xs text-blush-500 underline disabled:opacity-50"
                    >
                      הסרה
                    </button>
                  </li>
                );
              })}
            </ul>

            {editingMembers && (
              <div className="mt-3 flex flex-wrap gap-6">
                <div className="flex flex-col gap-2">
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
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-medium text-ink">ילדים</label>
                  <input
                    type="number"
                    min={0}
                    value={childrenInput}
                    onChange={(e) => setChildrenInput(e.target.value)}
                    onKeyDown={onEnterSave(handleSaveChildren)}
                    className="w-20 rounded-xl border border-zinc-200 p-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleSaveChildren}
                    className="self-start rounded-full bg-gold-400 px-4 py-1.5 text-xs font-semibold text-ink disabled:opacity-50"
                  >
                    שמירה
                  </button>
                </div>
              </div>
            )}

            {actionMessage && <p className="mt-2 text-sm text-red-600">{actionMessage}</p>}
          </td>
        </tr>
      )}
    </>
  );
}
