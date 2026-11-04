import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { toLocalIsraeliPhone } from "@/lib/phone";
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

/**
 * Children are a plain headcount on each Group, not Person rows — they count
 * toward attendance totals but never toward the song-quota denominator above,
 * since they never pick songs.
 */
export async function countChildren(client: DbClient = prisma): Promise<number> {
  const result = await client.group.aggregate({ _sum: { childrenCount: true } });
  return result._sum.childrenCount ?? 0;
}

export interface ChecklistChanges {
  statusUpdates: { personId: string; status: "COMING" | "NOT_COMING" }[];
  // Phone is optional — a head may not know everyone's number, but entering
  // it lets the admin (or the head themselves later) send that person's own
  // link via WhatsApp instead of forwarding it manually.
  newMembers: { name: string; phone: string | null }[];
}

/**
 * The family name for the admin table's group label, derived from a head's
 * full name — everything after the first word (e.g. "עמית בן יוסף" ->
 * "בן יוסף", since Hebrew family names are often two words). Null for a
 * single-word name, since there's nothing to take.
 */
export function deriveFamilyName(fullName: string): string | null {
  const words = fullName.trim().split(/\s+/);
  return words.length > 1 ? words.slice(1).join(" ") : null;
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
 * name in `newMembers`, so there's nothing to remove server-side.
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
    for (const member of changes.newMembers) {
      await tx.person.create({
        data: {
          groupId,
          name: member.name,
          // Silently dropped if it doesn't look like a real number, rather
          // than failing the whole save over one bad phone.
          phone: member.phone ? toLocalIsraeliPhone(member.phone) : null,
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
