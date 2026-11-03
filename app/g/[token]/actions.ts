"use server";

import { prisma } from "@/lib/db";
import { addPersonPick, removePick, type AddPickResult } from "@/lib/picks";
import { applyChecklistChanges, type ChecklistChanges } from "@/lib/people";
import { getEventSettings } from "@/lib/settings";
import type { EventPartKey } from "@/app/generated/prisma/client";
import type { Track } from "@/lib/songs/types";
import { revalidatePath } from "next/cache";

// personId and eventPartKey are bound server-side when this action is
// handed to the client component (see app/g/[token]/page.tsx) — the client
// can trigger the call but can never change which person/part it targets.
export async function addPersonPickAction(
  personId: string,
  eventPartKey: EventPartKey,
  track: Track,
): Promise<AddPickResult> {
  const result = await addPersonPick(personId, eventPartKey, track);
  if (result.ok) {
    const person = await prisma.person.findUnique({ where: { id: personId }, select: { token: true } });
    if (person) revalidatePath(`/g/${person.token}`);
  }
  return result;
}

export async function removePersonPickAction(personId: string, spotifyTrackId: string): Promise<void> {
  await removePick(spotifyTrackId, personId);
  const person = await prisma.person.findUnique({ where: { id: personId }, select: { token: true } });
  if (person) revalidatePath(`/g/${person.token}`);
}

export interface SaveChecklistState {
  error?: string;
}

/**
 * Applies every "who's coming" edit the head made in one request, sent only
 * when they press the final "done" button — not one round trip per click.
 * `headGroupId` is bound server-side from the visiting head's own token
 * lookup (see page.tsx) — the client can't forge a different group.
 */
export async function saveChecklistAction(headGroupId: string, changes: ChecklistChanges): Promise<SaveChecklistState> {
  const { registrationOpen } = await getEventSettings();
  if (!registrationOpen) {
    return { error: "ההרשמה נסגרה — אי אפשר לערוך יותר." };
  }

  try {
    await applyChecklistChanges(headGroupId, changes);
  } catch {
    return { error: "משהו השתבש, נסו שוב." };
  }

  const head = await prisma.person.findFirstOrThrow({ where: { groupId: headGroupId, role: "HEAD" } });
  revalidatePath(`/g/${head.token}`);
  return {};
}
