"use server";

import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import {
  addReceipt,
  createExpense,
  deleteExpense,
  deletePayer,
  deleteReceipt,
  getOrCreatePayer,
  renamePayer,
  setPayerSide,
  updateExpense,
  type PayerSide,
} from "@/lib/budget";
import { revalidatePath } from "next/cache";

const expenseSchema = z.object({
  description: z.string().trim().min(1).max(200),
  amount: z.coerce.number().int().min(0).max(10_000_000),
  payerId: z.string().trim().min(1),
  notes: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .transform((v) => (v ? v : null)),
});

const sideSchema = z.enum(["TCHELET", "YOTAM"]);

const MAX_RECEIPT_BYTES = 4 * 1024 * 1024;
const ALLOWED_RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

export interface AddExpenseState {
  error?: string;
}

async function fileToDataUrl(file: File): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  if (!ALLOWED_RECEIPT_TYPES.includes(file.type)) {
    return { ok: false, error: "קובץ הקבלה חייב להיות תמונה (JPEG/PNG/WEBP/HEIC)" };
  }
  if (file.size > MAX_RECEIPT_BYTES) {
    return { ok: false, error: "קובץ הקבלה גדול מדי (עד 4MB)" };
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  return { ok: true, dataUrl: `data:${file.type};base64,${buffer.toString("base64")}` };
}

export async function addExpenseAction(_prevState: AddExpenseState, formData: FormData): Promise<AddExpenseState> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    return { error: "לא מחוברת" };
  }

  const parsed = expenseSchema.safeParse({
    description: formData.get("description"),
    amount: formData.get("amount"),
    payerId: formData.get("payerId"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    return { error: "יש להזין תיאור, סכום ומשלם/ת" };
  }

  const files = formData.getAll("receipts").filter((f): f is File => f instanceof File && f.size > 0);
  const receiptDataUrls: string[] = [];
  for (const file of files) {
    const result = await fileToDataUrl(file);
    if (!result.ok) {
      return { error: result.error };
    }
    receiptDataUrls.push(result.dataUrl);
  }

  const expense = await createExpense(parsed.data);
  for (const dataUrl of receiptDataUrls) {
    await addReceipt(expense.id, dataUrl);
  }
  revalidatePath("/admin/budget");
  return {};
}

export async function updateExpenseAction(
  expenseId: string,
  data: { description: string; amount: number; payerId: string; notes?: string | null },
): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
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

export async function updateExpenseNotesAction(expenseId: string, notes: string): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  const trimmed = notes.trim();
  if (trimmed.length > 2000) {
    return { error: "ההערה ארוכה מדי" };
  }
  await updateExpense(expenseId, { notes: trimmed ? trimmed : null });
  revalidatePath("/admin/budget");
  return {};
}

export async function addReceiptAction(expenseId: string, formData: FormData): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  const file = formData.get("receipt");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "יש לבחור קובץ" };
  }
  const result = await fileToDataUrl(file);
  if (!result.ok) {
    return { error: result.error };
  }
  await addReceipt(expenseId, result.dataUrl);
  revalidatePath("/admin/budget");
  return {};
}

export async function deleteReceiptAction(receiptId: string): Promise<void> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  await deleteReceipt(receiptId);
  revalidatePath("/admin/budget");
}

export async function deleteExpenseAction(expenseId: string): Promise<void> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  await deleteExpense(expenseId);
  revalidatePath("/admin/budget");
}

export async function createPayerAction(name: string, side: PayerSide): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  const trimmed = name.trim();
  if (!trimmed) {
    return { error: "יש להזין שם" };
  }
  const parsedSide = sideSchema.safeParse(side);
  if (!parsedSide.success) {
    return { error: "יש לבחור צד" };
  }
  await getOrCreatePayer(trimmed, parsedSide.data);
  revalidatePath("/admin/budget");
  return {};
}

export async function setPayerSideAction(payerId: string, side: PayerSide): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  const parsedSide = sideSchema.safeParse(side);
  if (!parsedSide.success) {
    return { error: "יש לבחור צד" };
  }
  await setPayerSide(payerId, parsedSide.data);
  revalidatePath("/admin/budget");
  return {};
}

export async function renamePayerAction(payerId: string, name: string): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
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
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  const result = await deletePayer(payerId);
  if (!result.ok) {
    return { error: "אי אפשר למחוק משלם/ת עם הוצאות קיימות — קודם למחוק או להעביר את ההוצאות שלו/ה" };
  }
  revalidatePath("/admin/budget");
  return {};
}
