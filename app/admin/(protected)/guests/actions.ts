"use server";

import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";

const addGuestSchema = z.object({
  name: z.string().trim().min(1).max(60),
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((v) => (v ? v : undefined)),
});

export interface AddGuestState {
  error?: string;
}

export async function addGuest(_prevState: AddGuestState, formData: FormData): Promise<AddGuestState> {
  const session = await getSession();
  if (!session.isAdmin) {
    return { error: "לא מחוברת" };
  }

  const parsed = addGuestSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
  });
  if (!parsed.success) {
    return { error: "יש להזין שם" };
  }

  await prisma.guest.create({
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone,
      token: crypto.randomBytes(12).toString("base64url"),
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/guests");
  return {};
}

export async function deleteGuest(guestId: string): Promise<void> {
  const session = await getSession();
  if (!session.isAdmin) {
    throw new Error("UNAUTHORIZED");
  }
  await prisma.guest.delete({ where: { id: guestId } });
  revalidatePath("/admin");
  revalidatePath("/admin/guests");
}
