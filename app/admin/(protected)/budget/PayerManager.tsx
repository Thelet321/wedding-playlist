"use client";

import { useState, useTransition } from "react";
import { useCanEdit } from "@/components/EditPermission";
import { SIDE_LABELS, type PayerSide } from "@/lib/budget-constants";
import { createPayerAction, deletePayerAction, renamePayerAction, setPayerSideAction } from "./actions";

export interface Payer {
  id: string;
  name: string;
  side: string;
}

const SIDES: PayerSide[] = ["TCHELET", "YOTAM"];

export function PayerManager({ payers }: { payers: Payer[] }) {
  const canEdit = useCanEdit();
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSide, setNewSide] = useState<PayerSide>("TCHELET");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameInput, setRenameInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onEnter(save: () => void) {
    return (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        save();
      }
    };
  }

  function handleCreate() {
    const name = newName.trim();
    if (!name) return;
    startTransition(async () => {
      const result = await createPayerAction(name, newSide);
      if (result.error) {
        setError(result.error);
      } else {
        setError(null);
        setNewName("");
      }
    });
  }

  function handleToggleSide(payerId: string, currentSide: string) {
    const nextSide: PayerSide = currentSide === "TCHELET" ? "YOTAM" : "TCHELET";
    startTransition(async () => {
      const result = await setPayerSideAction(payerId, nextSide);
      if (result.error) setError(result.error);
    });
  }

  function handleRename(payerId: string) {
    const name = renameInput.trim();
    if (!name) {
      setRenamingId(null);
      return;
    }
    startTransition(async () => {
      const result = await renamePayerAction(payerId, name);
      if (result.error) {
        setError(result.error);
      } else {
        setError(null);
        setRenamingId(null);
      }
    });
  }

  function handleDelete(payerId: string, name: string) {
    if (!confirm(`למחוק את "${name}"?`)) return;
    startTransition(async () => {
      const result = await deletePayerAction(payerId);
      if (result.error) setError(result.error);
    });
  }

  if (!canEdit) return null;

  return (
    <div className="mt-3 rounded-xl border border-gold-100 p-3">
      <button type="button" onClick={() => setOpen((v) => !v)} className="text-sm font-medium text-gold-600 underline">
        {open ? "סגירת ניהול משלמים" : "ניהול משלמים (הוספה, שינוי שם, מחיקה)"}
      </button>
      {open && (
        <div className="mt-3 flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {payers.length === 0 && <span className="text-sm text-ink-muted">אין עדיין משלמים</span>}
            {payers.map((p) => (
              <div key={p.id} className="flex items-center gap-1.5 rounded-full bg-gold-100 px-2 py-1 text-xs text-ink">
                {renamingId === p.id ? (
                  <input
                    autoFocus
                    value={renameInput}
                    onChange={(e) => setRenameInput(e.target.value)}
                    onKeyDown={onEnter(() => handleRename(p.id))}
                    onBlur={() => handleRename(p.id)}
                    className="w-24 rounded border border-zinc-300 bg-white px-1 text-ink"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setRenameInput(p.name);
                      setRenamingId(p.id);
                    }}
                    title="שינוי שם"
                  >
                    {p.name}
                  </button>
                )}
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleToggleSide(p.id, p.side)}
                  className="rounded-full bg-white px-1.5 py-0.5 text-[10px] text-ink-muted"
                  title="לחיצה להחלפת צד"
                >
                  {SIDE_LABELS[p.side as PayerSide] ?? p.side}
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleDelete(p.id, p.name)}
                  className="text-ink-muted hover:text-blush-500"
                  aria-label={`מחיקת ${p.name}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={onEnter(handleCreate)}
              placeholder="שם משלם/ת חדש/ה"
              className="w-48 rounded-xl border border-zinc-200 p-1.5 text-sm"
            />
            <div className="flex overflow-hidden rounded-xl border border-zinc-200 text-xs">
              {SIDES.map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => setNewSide(side)}
                  className={`px-2 py-1.5 ${newSide === side ? "bg-gold-400 font-semibold text-ink" : "bg-white text-ink-muted"}`}
                >
                  {SIDE_LABELS[side]}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={isPending}
              onClick={handleCreate}
              className="rounded-full bg-gold-400 px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-50"
            >
              הוספה
            </button>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      )}
    </div>
  );
}
