"use server";

import { getSession } from "@/lib/auth/session";
import { addCouplePick, removePick, type AddPickResult } from "@/lib/picks";
import type { EventPartKey } from "@/app/generated/prisma/client";
import type { Track } from "@/lib/songs/types";
import { revalidatePath } from "next/cache";

async function assertAdmin() {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
}

export async function addCouplePickAction(eventPartKey: EventPartKey, track: Track): Promise<AddPickResult> {
  await assertAdmin();
  const result = await addCouplePick(eventPartKey, track);
  revalidatePath("/admin");
  revalidatePath("/admin/picks");
  return result;
}

export async function removeCouplePickAction(spotifyTrackId: string): Promise<void> {
  await assertAdmin();
  await removePick(spotifyTrackId);
  revalidatePath("/admin");
  revalidatePath("/admin/picks");
}
