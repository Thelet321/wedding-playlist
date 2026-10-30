import { prisma } from "@/lib/db";
import { Prisma, type EventPartKey } from "@/app/generated/prisma/client";
import { computeGuestQuota, computeTotalSlots } from "@/lib/songs/quota";
import type { Track } from "@/lib/songs/types";

export type AddPickResult =
  | { ok: true }
  | { ok: false; reason: "ALREADY_TAKEN" | "QUOTA_FULL" | "NOT_CONFIRMED" };

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

/** Adds a song pick for a guest, enforcing both their per-part quota and global song uniqueness. */
export async function addGuestPick(
  guestId: string,
  eventPartKey: EventPartKey,
  track: Track,
): Promise<AddPickResult> {
  try {
    return await prisma.$transaction(async (tx) => {
      const guest = await tx.guest.findUniqueOrThrow({ where: { id: guestId } });
      // Defense in depth: the guest page only renders song search once RSVP
      // is COMING, but this Server Function is reachable directly, so the
      // real check belongs here too, not just in the UI.
      if (guest.rsvpStatus !== "COMING") {
        return { ok: false, reason: "NOT_CONFIRMED" } as const;
      }

      const eventPart = await tx.eventPart.findUniqueOrThrow({ where: { key: eventPartKey } });
      const guestCount = await tx.guest.count({ where: { rsvpStatus: "COMING" } });
      const totalSlots = computeTotalSlots(eventPart.durationMinutes, eventPart.avgSongSeconds);
      const quota = computeGuestQuota(totalSlots, eventPart.coupleReservedCount, guestCount);

      const existingCount = await tx.songPick.count({
        where: { eventPartId: eventPart.id, guestId },
      });
      if (existingCount >= quota) {
        return { ok: false, reason: "QUOTA_FULL" } as const;
      }

      await tx.songPick.create({
        data: {
          eventPartId: eventPart.id,
          guestId,
          spotifyTrackId: track.id,
          trackName: track.name,
          artistName: track.artistName,
          durationMs: track.durationMs,
          albumArtUrl: track.albumArtUrl,
        },
      });
      return { ok: true } as const;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { ok: false, reason: "ALREADY_TAKEN" };
    }
    throw error;
  }
}

/** Adds a couple-chosen song, capped by that part's coupleReservedCount. */
export async function addCouplePick(eventPartKey: EventPartKey, track: Track): Promise<AddPickResult> {
  try {
    return await prisma.$transaction(async (tx) => {
      const eventPart = await tx.eventPart.findUniqueOrThrow({ where: { key: eventPartKey } });
      const existingCount = await tx.songPick.count({
        where: { eventPartId: eventPart.id, guestId: null },
      });
      if (existingCount >= eventPart.coupleReservedCount) {
        return { ok: false, reason: "QUOTA_FULL" } as const;
      }

      await tx.songPick.create({
        data: {
          eventPartId: eventPart.id,
          guestId: null,
          spotifyTrackId: track.id,
          trackName: track.name,
          artistName: track.artistName,
          durationMs: track.durationMs,
          albumArtUrl: track.albumArtUrl,
        },
      });
      return { ok: true } as const;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { ok: false, reason: "ALREADY_TAKEN" };
    }
    throw error;
  }
}

/**
 * Removes a pick by spotifyTrackId (globally unique, and what the client
 * already has after a search result — no extra round trip to learn the
 * pick's own database id). When `asGuestId` is provided (the guest-facing
 * page), only that guest's own picks may be removed — admin callers omit it.
 */
export async function removePick(spotifyTrackId: string, asGuestId?: string): Promise<void> {
  const where = asGuestId ? { spotifyTrackId, guestId: asGuestId } : { spotifyTrackId };
  await prisma.songPick.deleteMany({ where });
}

/** Frees every song a guest had picked — only COMING guests should hold reserved songs. */
export async function clearGuestPicks(guestId: string): Promise<void> {
  await prisma.songPick.deleteMany({ where: { guestId } });
}
