"use server";

import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { normalizePhone } from "@/lib/phone";
import {
  addAdminMembers,
  deleteGroupTag,
  deriveFamilyName,
  getOrCreateGroupTag,
  mergeGroups,
  renameGroupTag,
  replaceHead,
  updateGroupChildren,
  updateGroupTag,
  updatePersonName,
  updatePersonPhone,
  type ReplaceHeadResult,
} from "@/lib/people";
import { revalidatePath } from "next/cache";

const addGroupSchema = z.object({
  headName: z.string().trim().min(1).max(60),
  // Required — it's the WhatsApp invite number, nothing to send to without it.
  phone: z.string().trim().min(1).max(20),
  // One name per line — the couple's own best guess at who else is in this
  // group, seeded up front; the head can add/remove from their own page.
  memberNames: z.string().optional(),
  // A plain count, not individual people — see Group.childrenCount.
  childrenCount: z.coerce.number().int().min(0).max(20).optional().default(0),
  label: z.string().trim().min(1).max(40),
});

export interface AddGroupState {
  error?: string;
}

export async function addGroup(_prevState: AddGroupState, formData: FormData): Promise<AddGroupState> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    return { error: "לא מחוברת" };
  }

  const parsed = addGroupSchema.safeParse({
    headName: formData.get("headName"),
    phone: formData.get("phone"),
    memberNames: formData.get("memberNames"),
    childrenCount: formData.get("childrenCount"),
    label: formData.get("label") || null,
  });
  if (!parsed.success) {
    return { error: "יש להזין שם וטלפון לראש המשפחה, ולבחור תווית" };
  }

  const localPhone = normalizePhone(parsed.data.phone);
  if (!localPhone) {
    return { error: "מספר טלפון לא תקין" };
  }

  const memberNames = (parsed.data.memberNames ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const tag = await getOrCreateGroupTag(parsed.data.label);

  await prisma.group.create({
    data: {
      familyName: deriveFamilyName(parsed.data.headName),
      childrenCount: parsed.data.childrenCount,
      tagId: tag.id,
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
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  await prisma.group.delete({ where: { id: groupId } });
  revalidatePath("/admin");
  revalidatePath("/admin/guests");
}

/** Removes a single member (never the head — deleting the head deletes the whole group instead). */
export async function removeMemberAction(personId: string): Promise<void> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  await prisma.person.deleteMany({ where: { id: personId, role: "MEMBER" } });
  revalidatePath("/admin");
  revalidatePath("/admin/guests");
}

/** Stamped when the admin presses the wa.me "send" button — see lib/whatsapp.ts. */
export async function markReminderSentAction(personId: string): Promise<void> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  await prisma.person.update({ where: { id: personId }, data: { lastReminderSentAt: new Date() } });
  revalidatePath("/admin/guests");
}

/** The current head isn't coming — demotes them and promotes another member in their place. */
export async function replaceHeadAction(groupId: string): Promise<ReplaceHeadResult> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  const result = await replaceHead(groupId);
  revalidatePath("/admin");
  revalidatePath("/admin/guests");
  return result;
}

/** Adds more member names to an existing group — same as the first-time add, just later. */
export async function addGroupMembersAction(groupId: string, memberNamesText: string): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  const names = memberNamesText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (names.length === 0) {
    return { error: "יש להזין לפחות שם אחד" };
  }
  await addAdminMembers(groupId, names);
  revalidatePath("/admin");
  revalidatePath("/admin/guests");
  return {};
}

// Deliberately allowed for a VIEWER session too — filling in a missing phone
// number is the one edit a read-only admin is explicitly allowed to make.
export async function updatePersonPhoneAction(personId: string, phone: string): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin) {
    throw new Error("UNAUTHORIZED");
  }
  const localPhone = normalizePhone(phone);
  if (!localPhone) {
    return { error: "מספר טלפון לא תקין" };
  }
  await updatePersonPhone(personId, localPhone);
  revalidatePath("/admin/guests");
  return {};
}

export async function updatePersonNameAction(personId: string, name: string): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  const trimmed = name.trim();
  if (!trimmed) {
    return { error: "יש להזין שם" };
  }
  await updatePersonName(personId, trimmed);
  revalidatePath("/admin");
  revalidatePath("/admin/guests");
  return {};
}

/** Folds several groups into one, under a head picked from among their own heads. */
export async function mergeGroupsAction(groupIds: string[], newHeadPersonId: string): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  const result = await mergeGroups(groupIds, newHeadPersonId);
  if (!result.ok) {
    return {
      error:
        result.reason === "NEED_TWO_GROUPS" ? "יש לבחור לפחות שתי קבוצות" : "יש לבחור ראש קבוצה מתוך הקבוצות שנבחרו",
    };
  }
  revalidatePath("/admin");
  revalidatePath("/admin/guests");
  return {};
}

export async function updateGroupChildrenAction(groupId: string, childrenCount: number): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  if (!Number.isInteger(childrenCount) || childrenCount < 0 || childrenCount > 20) {
    return { error: "מספר ילדים לא תקין" };
  }
  await updateGroupChildren(groupId, childrenCount);
  revalidatePath("/admin");
  revalidatePath("/admin/guests");
  return {};
}

export async function updateGroupTagAction(groupId: string, tagId: string | null): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  await updateGroupTag(groupId, tagId);
  revalidatePath("/admin");
  revalidatePath("/admin/guests");
  return {};
}

/** Creates a new tag (or joins an existing one with the same name) and assigns it to the group in one step. */
export async function createGroupTagAction(groupId: string, name: string): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  const trimmed = name.trim();
  if (!trimmed) {
    return { error: "יש להזין שם לתווית" };
  }
  const tag = await getOrCreateGroupTag(trimmed);
  await updateGroupTag(groupId, tag.id);
  revalidatePath("/admin");
  revalidatePath("/admin/guests");
  return {};
}

/** Renames a tag everywhere it's used — tags are shared across groups, not per-group text. */
export async function renameGroupTagAction(tagId: string, name: string): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  const trimmed = name.trim();
  if (!trimmed) {
    return { error: "יש להזין שם לתווית" };
  }
  try {
    await renameGroupTag(tagId, trimmed);
  } catch {
    return { error: "כבר יש תווית בשם הזה" };
  }
  revalidatePath("/admin");
  revalidatePath("/admin/guests");
  return {};
}

/** Adds a new tag to the pool without assigning it to any group — for setting up tags ahead of time. */
export async function createStandaloneTagAction(name: string): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  const trimmed = name.trim();
  if (!trimmed) {
    return { error: "יש להזין שם לתווית" };
  }
  await getOrCreateGroupTag(trimmed);
  revalidatePath("/admin");
  revalidatePath("/admin/guests");
  return {};
}

/** Deleting a tag never deletes a group — any group that had it just reverts to "no tag". */
export async function deleteGroupTagAction(tagId: string): Promise<{ error?: string }> {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
  await deleteGroupTag(tagId);
  revalidatePath("/admin");
  revalidatePath("/admin/guests");
  return {};
}
