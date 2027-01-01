"use client";

import { useState, useTransition } from "react";
import { useCanEdit } from "@/components/EditPermission";
import {
  addReceiptAction,
  deleteExpenseAction,
  deleteReceiptAction,
  updateExpenseAction,
  updateExpenseNotesAction,
} from "./actions";
import type { Payer } from "./PayerManager";

export interface Receipt {
  id: string;
  data: string;
}

export interface Expense {
  id: string;
  description: string;
  amount: number;
  payerId: string;
  payerName: string;
  notes: string | null;
  receipts: Receipt[];
  createdAt: string;
}

export function ExpensesTable({ expenses, payers }: { expenses: Expense[]; payers: Payer[] }) {
  const canEdit = useCanEdit();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [payerId, setPayerId] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleNotesBlur(expenseId: string, notes: string) {
    startTransition(async () => {
      const result = await updateExpenseNotesAction(expenseId, notes);
      if (result.error) setError(result.error);
    });
  }

  function handleAddReceipt(expenseId: string, file: File) {
    const formData = new FormData();
    formData.set("receipt", file);
    startTransition(async () => {
      const result = await addReceiptAction(expenseId, formData);
      if (result.error) setError(result.error);
    });
  }

  function handleDeleteReceipt(receiptId: string) {
    startTransition(() => deleteReceiptAction(receiptId));
  }

  function startEdit(expense: Expense) {
    setEditingId(expense.id);
    setDescription(expense.description);
    setAmount(String(expense.amount));
    setPayerId(expense.payerId);
    setExpandedId(expense.id);
    setError(null);
  }

  function handleSave(expenseId: string) {
    const parsedAmount = Number(amount);
    startTransition(async () => {
      const result = await updateExpenseAction(expenseId, {
        description,
        amount: Number.isFinite(parsedAmount) ? parsedAmount : 0,
        payerId,
      });
      if (result.error) {
        setError(result.error);
      } else {
        setError(null);
        setEditingId(null);
      }
    });
  }

  function handleDelete(expenseId: string, description: string) {
    if (!confirm(`למחוק את ההוצאה "${description}"?`)) return;
    startTransition(() => deleteExpenseAction(expenseId));
  }

  if (expenses.length === 0) {
    return <p className="text-ink-muted">עדיין לא נוספו הוצאות.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-2xl bg-white p-4 shadow-sm">
      <table className="w-full text-start text-sm">
        <thead>
          <tr className="border-b border-gold-200 text-ink-muted">
            <th className="py-2 pe-3 text-start">על מה</th>
            <th className="py-2 pe-3 text-start">סכום</th>
            <th className="py-2 pe-3 text-start">מי שילם/ה</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((expense) => (
            <tr key={expense.id} className="border-b border-gold-100">
              {editingId === expense.id ? (
                <>
                  <td className="py-2 pe-3">
                    <input
                      autoFocus
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-40 rounded border border-zinc-200 p-1"
                    />
                  </td>
                  <td className="py-2 pe-3">
                    <input
                      type="number"
                      min={0}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-24 rounded border border-zinc-200 p-1"
                    />
                  </td>
                  <td className="py-2 pe-3">
                    <select value={payerId} onChange={(e) => setPayerId(e.target.value)} className="rounded border border-zinc-200 p-1">
                      {payers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedId(expandedId === expense.id ? null : expense.id)}
                      className="text-xs text-gold-600 underline"
                    >
                      פרטים{expense.receipts.length > 0 ? ` (${expense.receipts.length})` : ""}
                    </button>
                    <button type="button" disabled={isPending} onClick={() => handleSave(expense.id)} className="text-xs text-gold-600 underline">
                      שמירה
                    </button>
                    <button type="button" onClick={() => setEditingId(null)} className="text-xs text-ink-muted underline">
                      ביטול
                    </button>
                  </td>
                </>
              ) : (
                <>
                  <td className="py-2 pe-3 font-medium text-ink">{expense.description}</td>
                  <td className="py-2 pe-3 text-ink-muted">₪{expense.amount.toLocaleString()}</td>
                  <td className="py-2 pe-3 text-ink-muted">{expense.payerName}</td>
                  <td className="py-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedId(expandedId === expense.id ? null : expense.id)}
                      className="text-xs text-gold-600 underline"
                    >
                      פרטים{expense.receipts.length > 0 ? ` (${expense.receipts.length})` : ""}
                    </button>
                    {canEdit && (
                      <>
                        <button type="button" onClick={() => startEdit(expense)} className="text-xs text-gold-600 underline">
                          עריכה
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDelete(expense.id, expense.description)}
                          className="text-xs text-blush-500 underline disabled:opacity-50"
                        >
                          הסרה
                        </button>
                      </>
                    )}
                  </td>
                </>
              )}
            </tr>
          ))}
          {expenses
            .filter((e) => e.id === expandedId)
            .map((expense) => (
              <tr key={`${expense.id}-details`} className="border-b border-gold-100 bg-gold-50/50">
                <td colSpan={4} className="py-3">
                  <div className="flex flex-col gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-muted">הערות</label>
                      <textarea
                        rows={2}
                        readOnly={!canEdit}
                        defaultValue={notesDraft[expense.id] ?? expense.notes ?? ""}
                        onChange={(e) => setNotesDraft((prev) => ({ ...prev, [expense.id]: e.target.value }))}
                        onBlur={(e) => canEdit && handleNotesBlur(expense.id, e.target.value)}
                        placeholder="פרטים נוספים…"
                        className="w-full max-w-md rounded-xl border border-zinc-200 p-2 text-sm disabled:opacity-50"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-muted">קבלות / צילומי מסך</label>
                      <div className="flex flex-wrap items-center gap-2">
                        {expense.receipts.map((r) => (
                          <div key={r.id} className="relative">
                            <a href={r.data} target="_blank" rel="noreferrer">
                              <img src={r.data} alt="קבלה" className="h-16 w-16 rounded-lg border border-zinc-200 object-cover" />
                            </a>
                            {canEdit && (
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => handleDeleteReceipt(r.id)}
                                className="absolute -top-1.5 -end-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs text-blush-500 shadow"
                                aria-label="מחיקת קבלה"
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        ))}
                        {canEdit && (
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleAddReceipt(expense.id, file);
                              e.target.value = "";
                            }}
                            className="text-xs file:me-2 file:rounded-full file:border-0 file:bg-gold-100 file:px-2 file:py-1 file:text-xs"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </td>
              </tr>
            ))}
        </tbody>
      </table>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
