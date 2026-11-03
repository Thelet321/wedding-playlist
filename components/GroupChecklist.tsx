"use client";

import { useActionState, useState, useTransition } from "react";

interface Person {
  id: string;
  name: string;
  role: "HEAD" | "MEMBER";
  comingStatus: "COMING" | "NOT_COMING";
}

interface AddMemberState {
  error?: string;
}

export function GroupChecklist({
  people: initialPeople,
  toggleAction,
  removeAction,
  addMemberAction,
}: {
  people: Person[];
  toggleAction: (personId: string, status: "COMING" | "NOT_COMING") => Promise<void>;
  removeAction: (personId: string) => Promise<void>;
  addMemberAction: (prevState: AddMemberState, formData: FormData) => Promise<AddMemberState>;
}) {
  // Tracked locally so a checkbox click reflects instantly — the prop only
  // updates after the server round-trip + revalidation finishes, and a
  // controlled checkbox with no local state would otherwise snap back to
  // its old value until then.
  const [people, setPeople] = useState(initialPeople);
  const [isPending, startTransition] = useTransition();
  const [state, formAction, formPending] = useActionState(addMemberAction, {});

  function toggle(personId: string, checked: boolean) {
    const status = checked ? "COMING" : "NOT_COMING";
    setPeople((prev) => prev.map((p) => (p.id === personId ? { ...p, comingStatus: status } : p)));
    startTransition(() => toggleAction(personId, status));
  }

  function remove(personId: string) {
    setPeople((prev) => prev.filter((p) => p.id !== personId));
    startTransition(() => removeAction(personId));
  }

  return (
    <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold text-ink">מי מגיע?</h2>
      <p className="text-sm text-ink-muted">כולם מסומנים כ&quot;מגיעים&quot; כברירת מחדל — מסירים סימון למי שלא.</p>

      <ul className="space-y-2">
        {people.map((person) => (
          <li key={person.id} className="flex items-center gap-3">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={person.comingStatus === "COMING"}
                disabled={isPending}
                onChange={(e) => toggle(person.id, e.target.checked)}
              />
              <span className="text-ink">
                {person.name} {person.role === "HEAD" && <span className="text-xs text-ink-muted">(אתם)</span>}
              </span>
            </label>
            {person.role === "MEMBER" && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => remove(person.id)}
                className="text-xs text-blush-500 underline disabled:opacity-50"
              >
                הסרה
              </button>
            )}
          </li>
        ))}
      </ul>

      <form
        action={(formData) => {
          const name = String(formData.get("name") ?? "").trim();
          if (name) {
            setPeople((prev) => [
              ...prev,
              { id: `pending-${Date.now()}`, name, role: "MEMBER", comingStatus: "COMING" },
            ]);
          }
          return formAction(formData);
        }}
        className="flex items-end gap-3"
      >
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">הוספת עוד מישהו</label>
          <input name="name" required className="w-48 rounded-xl border border-zinc-200 p-2" />
        </div>
        <button
          type="submit"
          disabled={formPending}
          className="rounded-full bg-gold-400 px-5 py-2 font-semibold text-ink disabled:opacity-50"
        >
          {formPending ? "מוסיף/ה…" : "הוספה"}
        </button>
      </form>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
    </div>
  );
}
