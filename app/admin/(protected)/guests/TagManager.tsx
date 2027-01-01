"use client";

import { useState, useTransition } from "react";
import { useCanEdit } from "@/components/EditPermission";
import { createStandaloneTagAction, deleteGroupTagAction, renameGroupTagAction } from "./actions";
import { tagColorClass } from "@/lib/groupLabels";
import type { GroupTag } from "./GroupRow";

// Separate from the per-group tag picker on purpose: renaming here is
// explicitly a "change this everywhere" action, so it can't be confused
// with just assigning a tag to one group (see GroupRow's own select).
export function TagManager({ tags }: { tags: GroupTag[] }) {
  const canEdit = useCanEdit();
  const [open, setOpen] = useState(false);
  const [newTagName, setNewTagName] = useState("");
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
    const name = newTagName.trim();
    if (!name) return;
    startTransition(async () => {
      const result = await createStandaloneTagAction(name);
      if (result.error) {
        setError(result.error);
      } else {
        setError(null);
        setNewTagName("");
      }
    });
  }

  function handleRename(tagId: string) {
    const name = renameInput.trim();
    if (!name) {
      setRenamingId(null);
      return;
    }
    startTransition(async () => {
      const result = await renameGroupTagAction(tagId, name);
      if (result.error) {
        setError(result.error);
      } else {
        setError(null);
        setRenamingId(null);
      }
    });
  }

  function handleDelete(tagId: string, name: string) {
    if (!confirm(`למחוק את התווית "${name}"? קבוצות שסומנו איתה פשוט יישארו בלי תווית.`)) return;
    startTransition(async () => {
      await deleteGroupTagAction(tagId);
    });
  }

  if (!canEdit) return null;

  return (
    <div className="mt-3 rounded-xl border border-gold-100 p-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-sm font-medium text-gold-600 underline"
      >
        {open ? "סגירת ניהול תוויות" : "ניהול תוויות (הוספה, שינוי שם, מחיקה)"}
      </button>
      {open && (
        <div className="mt-3 flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {tags.length === 0 && <span className="text-sm text-ink-muted">אין עדיין תוויות</span>}
            {tags.map((t) => (
              <div
                key={t.id}
                className={`flex items-center gap-1.5 rounded-full px-2 py-1 text-xs ${tagColorClass(t.colorIndex)}`}
              >
                {renamingId === t.id ? (
                  <input
                    autoFocus
                    value={renameInput}
                    onChange={(e) => setRenameInput(e.target.value)}
                    onKeyDown={onEnter(() => handleRename(t.id))}
                    onBlur={() => handleRename(t.id)}
                    className="w-24 rounded border border-zinc-300 bg-white px-1 text-ink"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setRenameInput(t.name);
                      setRenamingId(t.id);
                    }}
                    title="שינוי שם בכל מקום שהתווית הזו מופיעה"
                  >
                    {t.name}
                  </button>
                )}
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleDelete(t.id, t.name)}
                  className="text-ink-muted hover:text-blush-500"
                  aria-label={`מחיקת התווית ${t.name}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              onKeyDown={onEnter(handleCreate)}
              placeholder="שם תווית חדשה"
              className="w-48 rounded-xl border border-zinc-200 p-1.5 text-sm"
            />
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
