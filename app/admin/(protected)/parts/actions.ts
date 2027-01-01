"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";

const updateSchema = z.object({
  partId: z.string().min(1),
  label: z.string().trim().min(1).max(60),
  durationMinutes: z.coerce.number().int().min(1).max(600),
  avgSongSeconds: z.coerce.number().int().min(30).max(600),
  coupleReservedCount: z.coerce.number().int().min(0).max(100),
});

export interface PartFormState {
  error?: string;
  success?: boolean;
}

export async function updateEventPart(_prevState: PartFormState, formData: FormData): Promise<PartFormState> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    return { error: "לא מחוברת" };
  }

  const parsed = updateSchema.safeParse({
    partId: formData.get("partId"),
    label: formData.get("label"),
    durationMinutes: formData.get("durationMinutes"),
    avgSongSeconds: formData.get("avgSongSeconds"),
    coupleReservedCount: formData.get("coupleReservedCount"),
  });

  if (!parsed.success) {
    return { error: "ערכים לא תקינים" };
  }

  const { partId, ...data } = parsed.data;
  await prisma.eventPart.update({ where: { id: partId }, data });
  revalidatePath("/admin");
  revalidatePath("/admin/parts");

  return { success: true };
}
