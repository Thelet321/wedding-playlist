"use server";

import { prisma } from "@/lib/db";
import { addGuestPick, clearGuestPicks, removePick, type AddPickResult } from "@/lib/picks";
import type { EventPartKey, RsvpStatus } from "@/app/generated/prisma/client";
import type { Track } from "@/lib/songs/types";
import { revalidatePath } from "next/cache";

// guestId and eventPartKey are bound server-side when this action is handed
// to the client component (see app/g/[token]/page.tsx) — the client can
// trigger the call but can never change which guest/part it targets.
export async function addGuestPickAction(
  guestId: string,
  eventPartKey: EventPartKey,
  track: Track,
): Promise<AddPickResult> {
  const result = await addGuestPick(guestId, eventPartKey, track);
  if (result.ok) {
    const guest = await prisma.guest.findUnique({ where: { id: guestId }, select: { token: true } });
    if (guest) revalidatePath(`/g/${guest.token}`);
  }
  return result;
}

export async function removeGuestPickAction(guestId: string, spotifyTrackId: string): Promise<void> {
  await removePick(spotifyTrackId, guestId);
  const guest = await prisma.guest.findUnique({ where: { id: guestId }, select: { token: true } });
  if (guest) revalidatePath(`/g/${guest.token}`);
}

const VALID_STATUSES: RsvpStatus[] = ["COMING", "MAYBE", "NOT_COMING"];

export async function setRsvpAction(guestId: string, status: RsvpStatus): Promise<void> {
  if (!VALID_STATUSES.includes(status)) {
    throw new Error(`Invalid RSVP status: ${status}`);
  }

  const guest = await prisma.guest.update({
    where: { id: guestId },
    data: { rsvpStatus: status, rsvpRespondedAt: new Date() },
  });

  // Only a COMING guest should hold reserved songs — stepping back to
  // "maybe"/"not coming" frees them for everyone else, same as removing a
  // guest entirely (see lib/picks.ts's clearGuestPicks).
  if (status !== "COMING") {
    await clearGuestPicks(guestId);
  }

  revalidatePath(`/g/${guest.token}`);
}
