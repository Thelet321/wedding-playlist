import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/app/generated/prisma/client";

type DbClient = typeof prisma | Prisma.TransactionClient;

/**
 * The denominator for every per-person song quota (see lib/songs/quota.ts) —
 * counts every COMING person across every group. Accepts an optional
 * transaction client so callers inside a `$transaction` stay consistent.
 */
export async function countComingPeople(client: DbClient = prisma): Promise<number> {
  return client.person.count({ where: { comingStatus: "COMING" } });
}

export interface ChecklistChanges {
  statusUpdates: { personId: string; status: "COMING" | "NOT_COMING" }[];
  newMemberNames: string[];
}

/**
 * Applies every edit a head made on their "who's coming" checklist in one
 * transaction, sent only when they press the final "done" button — not one
 * request per click, which felt slow and showed a loading flicker on every
 * single checkbox.
 *
 * There's no removal here by design: once a person exists (whether the
 * couple seeded them or a head added them in an earlier session), the head
 * can only toggle coming/not-coming, never delete the row outright — that
 * keeps the couple's view of "who was ever in this group" intact. The only
 * "undo" a head gets is removing someone they just added in the *current*,
 * unsent edit — which the client handles by simply never including that
 * name in `newMemberNames`, so there's nothing to remove server-side.
 */
export async function applyChecklistChanges(groupId: string, changes: ChecklistChanges): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const targetIds = changes.statusUpdates.map((u) => u.personId);
    if (targetIds.length > 0) {
      const owned = await tx.person.count({ where: { id: { in: targetIds }, groupId } });
      if (owned !== new Set(targetIds).size) {
        throw new Error("UNAUTHORIZED");
      }
    }

    for (const update of changes.statusUpdates) {
      await tx.person.update({ where: { id: update.personId }, data: { comingStatus: update.status } });
      // Only COMING people should hold reserved songs.
      if (update.status !== "COMING") {
        await tx.songPick.deleteMany({ where: { personId: update.personId } });
      }
    }
    for (const name of changes.newMemberNames) {
      await tx.person.create({
        data: {
          groupId,
          name,
          token: crypto.randomBytes(12).toString("base64url"),
          role: "MEMBER",
          comingStatus: "COMING",
          addedBy: "HEAD",
        },
      });
    }
  });
}

/** The couple adding more people to a group they already created — same as at creation time, PENDING until someone confirms. */
export async function addAdminMembers(groupId: string, names: string[]): Promise<void> {
  if (names.length === 0) return;
  await prisma.person.createMany({
    data: names.map((name) => ({
      groupId,
      name,
      token: crypto.randomBytes(12).toString("base64url"),
      role: "MEMBER",
      addedBy: "ADMIN",
    })),
  });
}

export type ReplaceHeadResult = { ok: true; newHeadId: string } | { ok: false; reason: "NO_OTHER_MEMBERS" };

/**
 * The head isn't coming after all, but the rest of the group still is — demotes
 * them to a regular (not-coming) member and promotes the earliest-added
 * remaining member to head in their place. Refuses rather than leaving a
 * group with no head at all (every group must always have exactly one) —
 * the admin UI falls back to suggesting deleting the whole group instead.
 */
export async function replaceHead(groupId: string): Promise<ReplaceHeadResult> {
  return prisma.$transaction(async (tx) => {
    const currentHead = await tx.person.findFirstOrThrow({ where: { groupId, role: "HEAD" } });
    const nextHead = await tx.person.findFirst({
      where: { groupId, role: "MEMBER" },
      orderBy: { createdAt: "asc" },
    });
    if (!nextHead) {
      return { ok: false, reason: "NO_OTHER_MEMBERS" } as const;
    }

    await tx.person.update({
      where: { id: currentHead.id },
      data: { role: "MEMBER", comingStatus: "NOT_COMING" },
    });
    await tx.songPick.deleteMany({ where: { personId: currentHead.id } });
    await tx.person.update({ where: { id: nextHead.id }, data: { role: "HEAD" } });

    return { ok: true, newHeadId: nextHead.id } as const;
  });
}

export async function updatePersonPhone(personId: string, phone: string | null): Promise<void> {
  await prisma.person.update({ where: { id: personId }, data: { phone } });
}

/**
 * Whether a group's head hasn't been nudged recently enough. Pulled out of
 * the admin guests page's render body — React's purity check flags a direct
 * `Date.now()` call inside a component.
 */
export function needsReminder(head: { lastReminderSentAt: Date | null }, thresholdDays: number): boolean {
  if (!head.lastReminderSentAt) return true;
  const cutoff = Date.now() - thresholdDays * 24 * 60 * 60 * 1000;
  return head.lastReminderSentAt.getTime() < cutoff;
}
