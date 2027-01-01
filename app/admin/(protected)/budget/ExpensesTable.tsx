"use client";

import { useState, useTransition } from "react";
import { deleteExpenseAction, updateExpenseAction } from "./actions";
import type { Payer } from "./PayerManager";

export interface Expense {
  id: string;
  description: string;
  amount: number;
  payerId: string;
  payerName: string;
  createdAt: string;
}

export function ExpensesTable({ expenses, payers }: { expenses: Expense[]; payers: Payer[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [payerId, setPayerId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function startEdit(expense: Expense) {
    setEditingId(expense.id);
    setDescription(expense.description);
    setAmount(String(expense.amount));
    setPayerId(expense.payerId);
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
                  <td className="py-2 flex gap-2">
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
                  <td className="py-2 flex gap-2">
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
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
