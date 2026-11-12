import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { normalizePhone } from "@/lib/phone";
import type { Prisma } from "@/app/generated/prisma/client";
import { TAG_COLORS } from "@/lib/groupLabels";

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
 * The "invited" side of the attendance total — everyone except people who
 * explicitly declined. A NOT_COMING person drops out of the headcount
 * entirely the moment they decline, not just out of the "coming" side.
 */
export async function countInvitedPeople(client: DbClient = prisma): Promise<number> {
  return client.person.count({ where: { comingStatus: { not: "NOT_COMING" } } });
}

/**
 * Children are a plain headcount on each Group, not Person rows — they count
 * toward attendance totals but never toward the song-quota denominator above,
 * since they never pick songs. Counted toward "invited" unless every person
 * in their own group has declined — same drop-out rule as countInvitedPeople,
 * since a child can't RSVP separately from their family.
 */
export async function countChildren(client: DbClient = prisma): Promise<number> {
  const groups = await client.group.findMany({
    where: { childrenCount: { gt: 0 }, people: { some: { comingStatus: { not: "NOT_COMING" } } } },
    select: { childrenCount: true },
  });
  return groups.reduce((sum, g) => sum + g.childrenCount, 0);
}

/**
 * Children whose family has actually confirmed — only counted once at least
 * one person in their own group is COMING, rather than assumed coming the
 * moment a number is entered. A child can't RSVP on their own, so this rides
 * on their family's own confirmed status instead of a status of its own.
 */
export async function countComingChildren(client: DbClient = prisma): Promise<number> {
  const groups = await client.group.findMany({
    where: { childrenCount: { gt: 0 }, people: { some: { comingStatus: "COMING" } } },
    select: { childrenCount: true },
  });
  return groups.reduce((sum, g) => sum + g.childrenCount, 0);
}

export interface TagSummaryRow {
  tagId: string | null;
  tagName: string;
  colorIndex: number | null;
  invitedPeople: number;
  comingPeople: number;
  invitedChildren: number;
  comingChildren: number;
}

/**
 * Per-tag breakdown of the same invited/coming rules as the counters above —
 * pure aggregation over already-fetched groups, not a DB query, since the
 * guests page already loads every group with its tag and people.
 */
export function summarizeByTag(
  groups: {
    childrenCount: number;
    tag: { id: string; name: string; colorIndex: number } | null;
    people: { comingStatus: "PENDING" | "COMING" | "NOT_COMING" }[];
  }[],
): TagSummaryRow[] {
  const buckets = new Map<string, TagSummaryRow>();
  for (const group of groups) {
    const key = group.tag?.id ?? "__none__";
    let row = buckets.get(key);
    if (!row) {
      row = {
        tagId: group.tag?.id ?? null,
        tagName: group.tag?.name ?? "ללא תווית",
        colorIndex: group.tag?.colorIndex ?? null,
        invitedPeople: 0,
        comingPeople: 0,
        invitedChildren: 0,
        comingChildren: 0,
      };
      buckets.set(key, row);
    }
    const invitedInGroup = group.people.filter((p) => p.comingStatus !== "NOT_COMING").length;
    const comingInGroup = group.people.filter((p) => p.comingStatus === "COMING").length;
    row.invitedPeople += invitedInGroup;
    row.comingPeople += comingInGroup;
    if (group.childrenCount > 0) {
      if (invitedInGroup > 0) row.invitedChildren += group.childrenCount;
      if (comingInGroup > 0) row.comingChildren += group.childrenCount;
    }
  }
  return Array.from(buckets.values()).sort((a, b) => a.tagName.localeCompare(b.tagName, "he"));
}

export interface ChecklistChanges {
  // PENDING is included so a head can explicitly reset someone back to
  // "don't know yet" after having toggled them — not just the untouched
  // default, but a real "undo" they can reach from the UI.
  statusUpdates: { personId: string; status: "COMING" | "NOT_COMING" | "PENDING" }[];
  // Phone is optional — a head may not know everyone's number, but entering
  // it lets the admin (or the head themselves later) send that person's own
  // link via WhatsApp instead of forwarding it manually.
  phoneUpdates: { personId: string; phone: string | null }[];
  newMembers: { name: string; phone: string | null }[];
  // The head's own count of children coming with them — they're the one who
  // actually knows this, not the admin at group-creation time.
  childrenCount: number;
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
    const targetIds = Array.from(
      new Set([...changes.statusUpdates.map((u) => u.personId), ...changes.phoneUpdates.map((u) => u.personId)]),
    );
    if (targetIds.length > 0) {
      const owned = await tx.person.count({ where: { id: { in: targetIds }, groupId } });
      if (owned !== targetIds.length) {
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
    for (const update of changes.phoneUpdates) {
      await tx.person.update({
        where: { id: update.personId },
        data: { phone: update.phone ? normalizePhone(update.phone) : null },
      });
    }
    for (const member of changes.newMembers) {
      await tx.person.create({
        data: {
          groupId,
          name: member.name,
          // Silently dropped if it doesn't look like a real number, rather
          // than failing the whole save over one bad phone.
          phone: member.phone ? normalizePhone(member.phone) : null,
          token: crypto.randomBytes(12).toString("base64url"),
          role: "MEMBER",
          comingStatus: "COMING",
          addedBy: "HEAD",
        },
      });
    }
    const childrenCount = Math.min(20, Math.max(0, Math.trunc(changes.childrenCount) || 0));
    await tx.group.update({ where: { id: groupId }, data: { childrenCount } });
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

export type MergeGroupsResult = { ok: true } | { ok: false; reason: "NEED_TWO_GROUPS" | "HEAD_NOT_IN_SELECTION" };

/**
 * Folds several groups into one — e.g. two families turning out to be one
 * household. `newHeadPersonId` must be one of the selected groups' existing
 * heads; that group survives (keeps its id, so its people's tokens/links
 * never change) and absorbs everyone else, including each other selected
 * group's children count. Every other selected group's head is demoted to a
 * plain member rather than removed — they keep their own token, phone and
 * RSVP status, just no longer the one managing the group.
 */
export async function mergeGroups(groupIds: string[], newHeadPersonId: string): Promise<MergeGroupsResult> {
  const uniqueGroupIds = Array.from(new Set(groupIds));
  if (uniqueGroupIds.length < 2) {
    return { ok: false, reason: "NEED_TWO_GROUPS" };
  }

  return prisma.$transaction(async (tx) => {
    const newHead = await tx.person.findFirst({
      where: { id: newHeadPersonId, groupId: { in: uniqueGroupIds }, role: "HEAD" },
    });
    if (!newHead) {
      return { ok: false, reason: "HEAD_NOT_IN_SELECTION" } as const;
    }

    const targetGroupId = newHead.groupId;
    const otherGroupIds = uniqueGroupIds.filter((id) => id !== targetGroupId);

    await tx.person.updateMany({
      where: { groupId: { in: uniqueGroupIds }, role: "HEAD", id: { not: newHeadPersonId } },
      data: { role: "MEMBER" },
    });
    await tx.person.updateMany({
      where: { groupId: { in: otherGroupIds } },
      data: { groupId: targetGroupId },
    });

    const otherGroups = await tx.group.findMany({ where: { id: { in: otherGroupIds } } });
    const childrenToFold = otherGroups.reduce((sum, g) => sum + g.childrenCount, 0);
    if (childrenToFold > 0) {
      await tx.group.update({ where: { id: targetGroupId }, data: { childrenCount: { increment: childrenToFold } } });
    }
    await tx.group.deleteMany({ where: { id: { in: otherGroupIds } } });

    return { ok: true } as const;
  });
}

export async function updatePersonPhone(personId: string, phone: string | null): Promise<void> {
  await prisma.person.update({ where: { id: personId }, data: { phone } });
}

export async function updatePersonName(personId: string, name: string): Promise<void> {
  await prisma.person.update({ where: { id: personId }, data: { name: name.trim() } });
}

export async function updatePersonPickQuota(personId: string, pickQuota: number): Promise<void> {
  await prisma.person.update({ where: { id: personId }, data: { pickQuota } });
}

export async function updateGroupChildren(groupId: string, childrenCount: number): Promise<void> {
  await prisma.group.update({ where: { id: groupId }, data: { childrenCount } });
}

export async function updateGroupTag(groupId: string, tagId: string | null): Promise<void> {
  await prisma.group.update({ where: { id: groupId }, data: { tagId } });
}

export async function listGroupTags(client: DbClient = prisma) {
  return client.groupTag.findMany({ orderBy: { name: "asc" } });
}

/** Creates a tag if its name doesn't already exist, or returns the existing one — a head/admin retyping an existing tag name joins it rather than erroring. */
export async function getOrCreateGroupTag(name: string) {
  const trimmed = name.trim();
  const existing = await prisma.groupTag.findUnique({ where: { name: trimmed } });
  if (existing) return existing;

  const count = await prisma.groupTag.count();
  return prisma.groupTag.create({ data: { name: trimmed, colorIndex: count % TAG_COLORS.length } });
}

export async function renameGroupTag(tagId: string, name: string): Promise<void> {
  await prisma.groupTag.update({ where: { id: tagId }, data: { name: name.trim() } });
}

/** Deleting a tag doesn't touch the groups that had it — Group.tagId just reverts to null (see the FK's ON DELETE SET NULL). */
export async function deleteGroupTag(tagId: string): Promise<void> {
  await prisma.groupTag.delete({ where: { id: tagId } });
}

function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

/**
 * The public "find my link" self-service flow — a guest types their full
 * name + phone instead of needing the WhatsApp link forwarded to them.
 * Matching is deliberately strict (exact name, exact phone) and every
 * failure returns the same `null` regardless of *why* it failed (no name
 * match, ambiguous name, wrong phone) — telling a stranger which part was
 * wrong would let them fish out who's actually on the guest list.
 *
 * A person with no phone on file yet gets "claimed" by whoever first
 * supplies the matching name — their entered phone is saved and the
 * identity is then locked (any later attempt needs that exact phone).
 */
export async function findPersonLink(name: string, phone: string): Promise<string | null> {
  const targetName = normalizeName(name);
  const targetPhone = normalizePhone(phone);
  if (!targetName || !targetPhone) return null;

  const people = await prisma.person.findMany({ select: { id: true, name: true, phone: true, token: true } });
  const matches = people.filter((p) => normalizeName(p.name) === targetName);
  if (matches.length !== 1) return null;

  const [person] = matches;
  if (person.phone === null) {
    await prisma.person.update({ where: { id: person.id }, data: { phone: targetPhone } });
    return person.token;
  }
  return person.phone === targetPhone ? person.token : null;
}
