"use client";

import { useState } from "react";

type ComingStatus = "PENDING" | "COMING" | "NOT_COMING";

interface Person {
  id: string;
  name: string;
  role: "HEAD" | "MEMBER";
  comingStatus: ComingStatus;
  phone: string | null;
}

// The local editing shape keeps phone as a plain string ("" = none) for
// every row, new or existing, so one input/save path covers both.
interface EditablePerson {
  id: string;
  name: string;
  role: "HEAD" | "MEMBER";
  comingStatus: ComingStatus;
  phone: string;
}

interface ChecklistChanges {
  statusUpdates: { personId: string; status: "COMING" | "NOT_COMING" | "PENDING" }[];
  phoneUpdates: { personId: string; phone: string | null }[];
  newMembers: { name: string; phone: string | null }[];
  childrenCount: number;
}

interface SaveState {
  error?: string;
}

let nextTempId = 0;

export function GroupChecklist({
  people: initialPeople,
  childrenCount: initialChildrenCount,
  saveAction,
}: {
  people: Person[];
  childrenCount: number;
  saveAction: (changes: ChecklistChanges) => Promise<SaveState>;
}) {
  // Every edit stays purely local until "סיום ושליחה" — no request per
  // click, so there's nothing to wait on while editing.
  const [people, setPeople] = useState<EditablePerson[]>(() =>
    initialPeople.map((p) => ({ ...p, phone: p.phone ?? "" })),
  );
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [childrenInput, setChildrenInput] = useState(String(initialChildrenCount));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Only a not-yet-sent addition (this editing session) can be removed —
  // anything already saved, by the couple or by a head in an earlier
  // session, can only be toggled to "not coming," never deleted.
  const originalIds = new Set(initialPeople.map((p) => p.id));

  function setStatus(personId: string, status: ComingStatus) {
    setSaved(false);
    setPeople((prev) => prev.map((p) => (p.id === personId ? { ...p, comingStatus: status } : p)));
  }

  function setPhone(personId: string, phone: string) {
    setSaved(false);
    setPeople((prev) => prev.map((p) => (p.id === personId ? { ...p, phone } : p)));
  }

  function remove(personId: string) {
    setSaved(false);
    setPeople((prev) => prev.filter((p) => p.id !== personId));
  }

  function addPerson() {
    const name = newName.trim();
    if (!name) return;
    setSaved(false);
    setPeople((prev) => [
      ...prev,
      { id: `new-${nextTempId++}`, name, phone: newPhone.trim(), role: "MEMBER", comingStatus: "COMING" },
    ]);
    setNewName("");
    setNewPhone("");
  }

  async function handleSave() {
    setError(null);

    const missingPhone = people.filter((p) => p.comingStatus === "COMING" && !p.phone.trim());
    if (missingPhone.length > 0) {
      setError(`צריך טלפון כדי לשלוח לינק אישי ל: ${missingPhone.map((p) => p.name).join(", ")}`);
      return;
    }

    setSaving(true);

    const childrenCount = Math.max(0, Number(childrenInput) || 0);
    const changes: ChecklistChanges = {
      statusUpdates: people
        .filter((p) => originalIds.has(p.id))
        .filter((p) => {
          const original = initialPeople.find((o) => o.id === p.id)!;
          return p.comingStatus !== original.comingStatus;
        })
        .map((p) => ({ personId: p.id, status: p.comingStatus })),
      phoneUpdates: people
        .filter((p) => originalIds.has(p.id))
        .filter((p) => {
          const original = initialPeople.find((o) => o.id === p.id)!;
          return (p.phone || null) !== (original.phone ?? null);
        })
        .map((p) => ({ personId: p.id, phone: p.phone || null })),
      newMembers: people
        .filter((p) => !originalIds.has(p.id))
        .map((p) => ({ name: p.name, phone: p.phone || null })),
      childrenCount,
    };

    const result = await saveAction(changes);
    setSaving(false);
    if (result.error) {
      setError(result.error);
    } else {
      setSaved(true);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold text-ink">מי מגיע?</h2>
      <p className="text-sm text-ink-muted">בסוף לוחצים &quot;סיום ושליחה&quot;.</p>

      <ul className="space-y-2">
        {people.map((person) => (
          <li key={person.id} className="flex flex-wrap items-center gap-3">
            <span className="text-ink">
              {person.name} {person.role === "HEAD" && <span className="text-xs text-ink-muted">(אתם)</span>}
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setStatus(person.id, "COMING")}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  person.comingStatus === "COMING" ? "bg-gold-400 text-ink" : "bg-zinc-100 text-ink-muted"
                }`}
              >
                מגיע/ה
              </button>
              <button
                type="button"
                onClick={() => setStatus(person.id, "NOT_COMING")}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  person.comingStatus === "NOT_COMING" ? "bg-blush-300 text-ink" : "bg-zinc-100 text-ink-muted"
                }`}
              >
                לא מגיע/ה
              </button>
              <button
                type="button"
                onClick={() => setStatus(person.id, "PENDING")}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  person.comingStatus === "PENDING" ? "bg-amber-200 text-ink" : "bg-zinc-100 text-ink-muted"
                }`}
              >
                לא יודע/ת
              </button>
            </div>
            <input
              type="tel"
              value={person.phone}
              onChange={(e) => setPhone(person.id, e.target.value)}
              placeholder="טלפון"
              className="ltr-field w-32 rounded-xl border border-zinc-200 p-1.5 text-sm"
            />
            {!originalIds.has(person.id) && (
              <button type="button" onClick={() => remove(person.id)} className="text-xs text-blush-500 underline">
                הסרה
              </button>
            )}
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">הוספת עוד מישהו</label>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addPerson();
              }
            }}
            className="w-40 rounded-xl border border-zinc-200 p-2"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">טלפון</label>
          <input
            type="tel"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addPerson();
              }
            }}
            placeholder="050-1234567"
            className="ltr-field w-36 rounded-xl border border-zinc-200 p-2"
          />
        </div>
        <button
          type="button"
          onClick={addPerson}
          className="rounded-full bg-zinc-100 px-5 py-2 font-semibold text-ink"
        >
          הוספה
        </button>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-ink">כמה ילדים מגיעים</label>
        <input
          type="number"
          min={0}
          value={childrenInput}
          onChange={(e) => {
            setSaved(false);
            setChildrenInput(e.target.value);
          }}
          className="w-20 rounded-xl border border-zinc-200 p-2"
        />
      </div>

      <div className="border-t border-gold-100 pt-3">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="rounded-full bg-gold-400 px-6 py-2.5 font-semibold text-ink disabled:opacity-50"
        >
          {saving ? "שולח/ת…" : "סיום ושליחה ✓"}
        </button>
        {saved && <p className="mt-2 text-sm text-green-700">נשלח ונשמר ✓</p>}
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}
