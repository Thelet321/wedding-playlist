"use server";

import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import {
  createExpense,
  deleteExpense,
  deletePayer,
  getOrCreatePayer,
  renamePayer,
  updateExpense,
} from "@/lib/budget";
import { revalidatePath } from "next/cache";

const expenseSchema = z.object({
  description: z.string().trim().min(1).max(200),
  amount: z.coerce.number().int().min(0).max(10_000_000),
  payerId: z.string().trim().min(1),
});

export interface AddExpenseState {
  error?: string;
}

export async function addExpenseAction(_prevState: AddExpenseState, formData: FormData): Promise<AddExpenseState> {
  const session = await getSession();
  if (!session.isAdmin) {
    return { error: "לא מחוברת" };
  }

  const parsed = expenseSchema.safeParse({
    description: formData.get("description"),
    amount: formData.get("amount"),
    payerId: formData.get("payerId"),
  });
  if (!parsed.success) {
    return { error: "יש להזין תיאור, סכום ומשלם/ת" };
  }

  await createExpense(parsed.data);
  revalidatePath("/admin/budget");
  return {};
}

export async function updateExpenseAction(
  expenseId: string,
  data: { description: string; amount: number; payerId: string },
): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin) {
    throw new Error("UNAUTHORIZED");
  }
  const parsed = expenseSchema.safeParse(data);
  if (!parsed.success) {
    return { error: "יש להזין תיאור, סכום ומשלם/ת" };
  }
  await updateExpense(expenseId, parsed.data);
  revalidatePath("/admin/budget");
  return {};
}

export async function deleteExpenseAction(expenseId: string): Promise<void> {
  const session = await getSession();
  if (!session.isAdmin) {
    throw new Error("UNAUTHORIZED");
  }
  await deleteExpense(expenseId);
  revalidatePath("/admin/budget");
}

export async function createPayerAction(name: string): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin) {
    throw new Error("UNAUTHORIZED");
  }
  const trimmed = name.trim();
  if (!trimmed) {
    return { error: "יש להזין שם" };
  }
  await getOrCreatePayer(trimmed);
  revalidatePath("/admin/budget");
  return {};
}

export async function renamePayerAction(payerId: string, name: string): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin) {
    throw new Error("UNAUTHORIZED");
  }
  const trimmed = name.trim();
  if (!trimmed) {
    return { error: "יש להזין שם" };
  }
  try {
    await renamePayer(payerId, trimmed);
  } catch {
    return { error: "כבר קיים משלם/ת בשם הזה" };
  }
  revalidatePath("/admin/budget");
  return {};
}

export async function deletePayerAction(payerId: string): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin) {
    throw new Error("UNAUTHORIZED");
  }
  const result = await deletePayer(payerId);
  if (!result.ok) {
    return { error: "אי אפשר למחוק משלם/ת עם הוצאות קיימות — קודם למחוק או להעביר את ההוצאות שלו/ה" };
  }
  revalidatePath("/admin/budget");
  return {};
}
