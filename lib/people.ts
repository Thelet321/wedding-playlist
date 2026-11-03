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

/** A head adding someone to their own group — always counted as coming (the point of adding them). */
export async function addMember(groupId: string, name: string): Promise<void> {
  await prisma.person.create({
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

/** Only ever called for a person already verified to belong to the acting head's own group. */
export async function setComingStatus(personId: string, status: "COMING" | "NOT_COMING"): Promise<void> {
  await prisma.person.update({ where: { id: personId }, data: { comingStatus: status } });
}

export async function removeMember(personId: string): Promise<void> {
  // role check happens at the call site (never remove a HEAD this way)
  await prisma.person.delete({ where: { id: personId } });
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
