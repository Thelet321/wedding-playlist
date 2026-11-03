"use server";

import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { toLocalIsraeliPhone } from "@/lib/phone";
import { revalidatePath } from "next/cache";

const addGroupSchema = z.object({
  headName: z.string().trim().min(1).max(60),
  // Required — it's the WhatsApp invite number, nothing to send to without it.
  phone: z.string().trim().min(1).max(20),
  familyName: z.string().trim().max(60).optional(),
  // One name per line — the couple's own best guess at who else is in this
  // group, seeded up front; the head can add/remove from their own page.
  memberNames: z.string().optional(),
});

export interface AddGroupState {
  error?: string;
}

export async function addGroup(_prevState: AddGroupState, formData: FormData): Promise<AddGroupState> {
  const session = await getSession();
  if (!session.isAdmin) {
    return { error: "לא מחוברת" };
  }

  const parsed = addGroupSchema.safeParse({
    headName: formData.get("headName"),
    phone: formData.get("phone"),
    familyName: formData.get("familyName"),
    memberNames: formData.get("memberNames"),
  });
  if (!parsed.success) {
    return { error: "יש להזין שם וטלפון לראש המשפחה" };
  }

  const localPhone = toLocalIsraeliPhone(parsed.data.phone);
  if (!localPhone) {
    return { error: "מספר טלפון לא תקין" };
  }

  const memberNames = (parsed.data.memberNames ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  await prisma.group.create({
    data: {
      familyName: parsed.data.familyName || null,
      people: {
        create: [
          {
            name: parsed.data.headName,
            phone: localPhone,
            token: crypto.randomBytes(12).toString("base64url"),
            role: "HEAD",
          },
          ...memberNames.map((name) => ({
            name,
            token: crypto.randomBytes(12).toString("base64url"),
            role: "MEMBER" as const,
          })),
        ],
      },
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/guests");
  return {};
}

/** Deletes an entire group (head + members) — cascades via the Person->Group relation. */
export async function deleteGroup(groupId: string): Promise<void> {
  const session = await getSession();
  if (!session.isAdmin) {
    throw new Error("UNAUTHORIZED");
  }
  await prisma.group.delete({ where: { id: groupId } });
  revalidatePath("/admin");
  revalidatePath("/admin/guests");
}

/** Removes a single member (never the head — deleting the head deletes the whole group instead). */
export async function removeMemberAction(personId: string): Promise<void> {
  const session = await getSession();
  if (!session.isAdmin) {
    throw new Error("UNAUTHORIZED");
  }
  await prisma.person.deleteMany({ where: { id: personId, role: "MEMBER" } });
  revalidatePath("/admin");
  revalidatePath("/admin/guests");
}

/** Stamped when the admin presses the wa.me "send" button — see lib/whatsapp.ts. */
export async function markReminderSentAction(personId: string): Promise<void> {
  const session = await getSession();
  if (!session.isAdmin) {
    throw new Error("UNAUTHORIZED");
  }
  await prisma.person.update({ where: { id: personId }, data: { lastReminderSentAt: new Date() } });
  revalidatePath("/admin/guests");
}
