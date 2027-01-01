import { prisma } from "@/lib/db";
import type { PayerSide } from "@/lib/budget-constants";

export type { PayerSide };

export async function listPayers() {
  return prisma.payer.findMany({ orderBy: { createdAt: "asc" } });
}

export async function listExpenses() {
  return prisma.expense.findMany({
    include: { payer: true, receipts: { orderBy: { createdAt: "asc" } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOrCreatePayer(name: string, side: PayerSide) {
  return prisma.payer.upsert({
    where: { name },
    update: {},
    create: { name, side },
  });
}

export async function renamePayer(payerId: string, name: string) {
  await prisma.payer.update({ where: { id: payerId }, data: { name } });
}

export async function setPayerSide(payerId: string, side: PayerSide) {
  await prisma.payer.update({ where: { id: payerId }, data: { side } });
}

/** Deleting a payer who still has expenses would orphan them — block it instead. */
export async function deletePayer(payerId: string): Promise<{ ok: true } | { ok: false; reason: "HAS_EXPENSES" }> {
  const expenseCount = await prisma.expense.count({ where: { payerId } });
  if (expenseCount > 0) {
    return { ok: false, reason: "HAS_EXPENSES" };
  }
  await prisma.payer.delete({ where: { id: payerId } });
  return { ok: true };
}

export async function createExpense(data: { description: string; amount: number; payerId: string; notes?: string | null }) {
  return prisma.expense.create({ data });
}

export async function updateExpense(
  expenseId: string,
  data: Partial<{ description: string; amount: number; payerId: string; notes: string | null }>,
) {
  await prisma.expense.update({ where: { id: expenseId }, data });
}

export async function deleteExpense(expenseId: string) {
  await prisma.expense.delete({ where: { id: expenseId } });
}

/** `data` is a full data URL (e.g. "data:image/jpeg;base64,..."), capped client- and server-side at a few MB. */
export async function addReceipt(expenseId: string, data: string) {
  return prisma.receipt.create({ data: { expenseId, data } });
}

export async function deleteReceipt(receiptId: string) {
  await prisma.receipt.delete({ where: { id: receiptId } });
}

export interface BudgetSummary {
  total: number;
  half: number;
  sides: { side: PayerSide; paid: number; balance: number }[];
  byPayer: { payerId: string; payerName: string; side: PayerSide; paid: number }[];
}

/**
 * Every payer belongs to one of the two sides (there can be several payers
 * per side), and the whole budget splits 50/50 between the sides, not
 * between individual payers. `balance` on a side is how far that side is
 * from having covered its own half (positive = paid more than its half,
 * negative = still owes to reach it).
 */
export function summarizeBudget(
  expenses: { amount: number; payerId: string; payer: { name: string; side: string } }[],
  payers: { id: string; name: string; side: string }[],
): BudgetSummary {
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const half = total / 2;

  const paidByPayer = new Map<string, number>();
  for (const e of expenses) {
    paidByPayer.set(e.payerId, (paidByPayer.get(e.payerId) ?? 0) + e.amount);
  }

  const byPayer = payers.map((p) => ({
    payerId: p.id,
    payerName: p.name,
    side: p.side as PayerSide,
    paid: paidByPayer.get(p.id) ?? 0,
  }));

  const sides = (["TCHELET", "YOTAM"] as const).map((side) => {
    const paid = byPayer.filter((p) => p.side === side).reduce((sum, p) => sum + p.paid, 0);
    return { side, paid, balance: paid - half };
  });

  return { total, half, sides, byPayer };
}
