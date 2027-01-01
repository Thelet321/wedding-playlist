"use client";

import { useState } from "react";
import { useCanEdit } from "@/components/EditPermission";
import { toWhatsAppPhone } from "@/lib/phone";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { markReminderSentAction } from "./actions";

export interface BroadcastRecipient {
  id: string;
  name: string;
  phone: string | null;
  role: "HEAD" | "MEMBER";
}

type Target = "heads" | "everyone";

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0];
}

// WhatsApp deliberately has no "send to many at once" from a plain wa.me
// link (that needs the paid Business API) — this just queues up the same
// personalized message for each recipient, one wa.me tab at a time, so she
// only has to press the real Send button in WhatsApp itself each time.
export function BroadcastWhatsApp({ recipients }: { recipients: BroadcastRecipient[] }) {
  const canEdit = useCanEdit();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [target, setTarget] = useState<Target>("heads");
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);

  if (!canEdit) return null;

  const pool = target === "heads" ? recipients.filter((r) => r.role === "HEAD") : recipients;
  const withPhone = pool.filter((r) => toWhatsAppPhone(r.phone ?? "") !== null);

  function reset() {
    setStarted(false);
    setIndex(0);
  }

  function sendCurrent() {
    const person = withPhone[index];
    if (!person) return;
    const whatsAppPhone = toWhatsAppPhone(person.phone ?? "");
    if (!whatsAppPhone) return;
    const personalized = message.replaceAll("{שם}", firstName(person.name));
    window.open(buildWhatsAppUrl(whatsAppPhone, personalized), "_blank");
    markReminderSentAction(person.id);
    setIndex((i) => i + 1);
  }

  const current = withPhone[index];

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <button type="button" onClick={() => setOpen((v) => !v)} className="text-sm font-medium text-gold-600 underline">
        {open ? "סגירת שליחת הודעה לכולם" : "שליחת הודעה לכולם בוואטסאפ"}
      </button>
      {open && (
        <div className="mt-3 flex flex-col gap-3">
          {!started ? (
            <>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">הודעה</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                  placeholder="היי {שם}, ..."
                  className="w-full max-w-lg rounded-xl border border-zinc-200 p-2 text-sm"
                />
                <p className="mt-1 text-xs text-ink-muted">אפשר לכתוב &quot;&#123;שם&#125;&quot; והוא יוחלף בשם הפרטי של כל נמען/ת.</p>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">למי לשלוח</label>
                <select
                  value={target}
                  onChange={(e) => setTarget(e.target.value as Target)}
                  className="rounded-xl border border-zinc-200 p-2 text-sm"
                >
                  <option value="heads">רק ראשי משפחות (אחד/ת לכל קבוצה)</option>
                  <option value="everyone">כל מי שיש לו/ה טלפון</option>
                </select>
              </div>
              <p className="text-sm text-ink-muted">{withPhone.length} נמענים עם מספר טלפון תקין.</p>
              <button
                type="button"
                disabled={!message.trim() || withPhone.length === 0}
                onClick={() => setStarted(true)}
                className="self-start rounded-full bg-gold-400 px-5 py-2 font-semibold text-ink disabled:opacity-50"
              >
                התחלת שליחה
              </button>
            </>
          ) : current ? (
            <>
              <p className="text-sm text-ink-muted">
                נמען/ת {index + 1} מתוך {withPhone.length}
              </p>
              <p className="font-medium text-ink">{current.name}</p>
              <p className="whitespace-pre-wrap rounded-xl bg-gold-50 p-3 text-sm text-ink">
                {message.replaceAll("{שם}", firstName(current.name))}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={sendCurrent}
                  className="rounded-full bg-gold-400 px-5 py-2 font-semibold text-ink"
                >
                  פתיחה בוואטסאפ ומעבר הבא 💬
                </button>
                <button type="button" onClick={() => setIndex((i) => i + 1)} className="text-sm text-ink-muted underline">
                  דילוג בלי לשלוח
                </button>
                <button type="button" onClick={reset} className="text-sm text-blush-500 underline">
                  עצירה
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-sage-700">נשלח/הוצג לכולם ✓</p>
              <button type="button" onClick={reset} className="self-start text-sm text-gold-600 underline">
                חזרה להתחלה
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
