"use server";

import { prisma } from "@/lib/db";
import { addPersonPick, clearPersonPicks, removePick, type AddPickResult } from "@/lib/picks";
import { addMember, removeMember, setComingStatus } from "@/lib/people";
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

async function assertHeadOwnsTarget(headGroupId: string, targetPersonId: string): Promise<{ role: "HEAD" | "MEMBER" }> {
  const target = await prisma.person.findUniqueOrThrow({ where: { id: targetPersonId } });
  if (target.groupId !== headGroupId) {
    throw new Error("UNAUTHORIZED");
  }
  return target;
}

/**
 * Toggles whether a specific person in the head's own group is coming.
 * `headGroupId` is bound server-side from the visiting head's own token
 * lookup (see page.tsx) — the client can't forge a different group.
 */
export async function setComingStatusAction(
  headGroupId: string,
  targetPersonId: string,
  status: "COMING" | "NOT_COMING",
): Promise<void> {
  const { registrationOpen } = await getEventSettings();
  if (!registrationOpen) {
    throw new Error("REGISTRATION_CLOSED");
  }
  await assertHeadOwnsTarget(headGroupId, targetPersonId);

  await setComingStatus(targetPersonId, status);
  // Only COMING people should hold reserved songs — stepping back to
  // "not coming" frees them for everyone else.
  if (status !== "COMING") {
    await clearPersonPicks(targetPersonId);
  }

  const head = await prisma.person.findFirstOrThrow({ where: { groupId: headGroupId, role: "HEAD" } });
  revalidatePath(`/g/${head.token}`);
}

export async function removeMemberAction(headGroupId: string, targetPersonId: string): Promise<void> {
  const { registrationOpen } = await getEventSettings();
  if (!registrationOpen) {
    throw new Error("REGISTRATION_CLOSED");
  }
  const target = await assertHeadOwnsTarget(headGroupId, targetPersonId);
  if (target.role === "HEAD") {
    throw new Error("CANNOT_REMOVE_HEAD");
  }
  await removeMember(targetPersonId);

  const head = await prisma.person.findFirstOrThrow({ where: { groupId: headGroupId, role: "HEAD" } });
  revalidatePath(`/g/${head.token}`);
}

export interface AddMemberState {
  error?: string;
}

export async function addMemberAction(
  headGroupId: string,
  _prevState: AddMemberState,
  formData: FormData,
): Promise<AddMemberState> {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) {
    return { error: "יש להזין שם" };
  }

  const { registrationOpen } = await getEventSettings();
  if (!registrationOpen) {
    return { error: "ההרשמה נסגרה — אי אפשר להוסיף עוד." };
  }

  await addMember(headGroupId, name);

  const head = await prisma.person.findFirstOrThrow({ where: { groupId: headGroupId, role: "HEAD" } });
  revalidatePath(`/g/${head.token}`);
  return {};
}
