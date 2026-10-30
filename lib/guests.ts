import { prisma } from "@/lib/db";

// The denominator for every per-guest song quota (see lib/songs/quota.ts) —
// only guests who actually confirmed COMING count, so someone who hasn't
// answered yet (or said no) doesn't shrink everyone else's share.
export function countComingGuests(): Promise<number> {
  return prisma.guest.count({ where: { rsvpStatus: "COMING" } });
}

/**
 * Whether a guest is still undecided and hasn't been nudged recently enough.
 * Pulled out of the admin guests page's render body — React's purity check
 * flags a direct `Date.now()` call inside a component.
 */
export function needsRsvpReminder(
  guest: { rsvpStatus: string; lastReminderSentAt: Date | null },
  thresholdDays: number,
): boolean {
  if (guest.rsvpStatus !== "PENDING" && guest.rsvpStatus !== "MAYBE") return false;
  if (!guest.lastReminderSentAt) return true;
  const cutoff = Date.now() - thresholdDays * 24 * 60 * 60 * 1000;
  return guest.lastReminderSentAt.getTime() < cutoff;
}
