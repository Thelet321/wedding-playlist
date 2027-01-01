import { prisma } from "@/lib/db";

export async function listPayers() {
  return prisma.payer.findMany({ orderBy: { createdAt: "asc" } });
}

export async function listExpenses() {
  return prisma.expense.findMany({
    include: { payer: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOrCreatePayer(name: string) {
  return prisma.payer.upsert({
    where: { name },
    update: {},
    create: { name },
  });
}

export async function renamePayer(payerId: string, name: string) {
  await prisma.payer.update({ where: { id: payerId }, data: { name } });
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

export async function createExpense(data: { description: string; amount: number; payerId: string }) {
  return prisma.expense.create({ data });
}

export async function updateExpense(
  expenseId: string,
  data: Partial<{ description: string; amount: number; payerId: string }>,
) {
  await prisma.expense.update({ where: { id: expenseId }, data });
}

export async function deleteExpense(expenseId: string) {
  await prisma.expense.delete({ where: { id: expenseId } });
}

export interface BudgetSummary {
  total: number;
  half: number;
  byPayer: { payerId: string; payerName: string; paid: number; balance: number }[];
}

/**
 * The whole budget is meant to split 50/50 regardless of which payer
 * actually fronted each line item — `balance` is how far each payer is from
 * having covered their own half (positive = paid more than their half,
 * negative = still owes to reach it). Anyone paying who isn't part of the
 * 50/50 split (e.g. the couple themselves covering something) still counts
 * toward the total, which is why balances across all payers don't
 * necessarily sum to zero.
 */
export function summarizeBudget(
  expenses: { amount: number; payerId: string; payer: { name: string } }[],
  payers: { id: string; name: string }[],
): BudgetSummary {
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const half = total / 2;

  const paidByPayer = new Map<string, number>();
  for (const e of expenses) {
    paidByPayer.set(e.payerId, (paidByPayer.get(e.payerId) ?? 0) + e.amount);
  }

  const byPayer = payers.map((p) => {
    const paid = paidByPayer.get(p.id) ?? 0;
    return { payerId: p.id, payerName: p.name, paid, balance: paid - half };
  });

  return { total, half, byPayer };
}
