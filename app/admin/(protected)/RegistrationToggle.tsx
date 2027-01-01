"use client";

import { useTransition } from "react";
import { useCanEdit } from "@/components/EditPermission";
import { closeRegistrationAction, openRegistrationAction } from "./actions";

export function RegistrationToggle({ registrationOpen }: { registrationOpen: boolean }) {
  const [isPending, startTransition] = useTransition();
  const canEdit = useCanEdit();

  function close() {
    if (confirm("לסגור את ההרשמה? אחרי זה אף אחד לא יוכל לשנות תשובת הגעה או להוסיף בני משפחה — אבל בחירת השירים תיפתח לכולם.")) {
      startTransition(() => closeRegistrationAction());
    }
  }

  function reopen() {
    if (confirm("לפתוח את ההרשמה מחדש? בחירת שירים תיסגר עד שתסגרו אותה שוב.")) {
      startTransition(() => openRegistrationAction());
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <div>
        <p className="font-bold text-ink">
          שלב נוכחי: {registrationOpen ? "הרשמה פתוחה (אישורי הגעה + הוספת בני משפחה)" : "בחירת שירים פתוחה"}
        </p>
        <p className="text-sm text-ink-muted">
          {registrationOpen ? "מומלץ לסגור שבוע לפני האירוע." : "אפשר לשלוח הודעת בחירת שירים."}
        </p>
      </div>
      {canEdit && (
        <button
          type="button"
          disabled={isPending}
          onClick={registrationOpen ? close : reopen}
          className="rounded-full bg-gold-400 px-5 py-2 font-semibold text-ink disabled:opacity-50"
        >
          {registrationOpen ? "סגירת ההרשמה ופתיחת בחירת שירים" : "פתיחת ההרשמה מחדש"}
        </button>
      )}
    </div>
  );
}
