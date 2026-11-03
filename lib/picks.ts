import { prisma } from "@/lib/db";
import { Prisma, type EventPartKey } from "@/app/generated/prisma/client";
import { computePerPersonQuota, computeTotalSlots } from "@/lib/songs/quota";
import { countComingPeople } from "@/lib/people";
import { getEventSettings } from "@/lib/settings";
import type { Track } from "@/lib/songs/types";

export type AddPickResult =
  | { ok: true }
  | { ok: false; reason: "ALREADY_TAKEN" | "QUOTA_FULL" | "NOT_CONFIRMED" | "SONGS_NOT_OPEN_YET" };

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

/** Adds a song pick for a person, enforcing both their per-part quota and global song uniqueness. */
export async function addPersonPick(personId: string, eventPartKey: EventPartKey, track: Track): Promise<AddPickResult> {
  try {
    return await prisma.$transaction(async (tx) => {
      const person = await tx.person.findUniqueOrThrow({ where: { id: personId } });
      // Defense in depth: the song page only renders once a person is
      // COMING and registration is closed, but this Server Function is
      // reachable directly, so the real checks belong here too.
      if (person.comingStatus !== "COMING") {
        return { ok: false, reason: "NOT_CONFIRMED" } as const;
      }

      const { registrationOpen } = await getEventSettings();
      if (registrationOpen) {
        return { ok: false, reason: "SONGS_NOT_OPEN_YET" } as const;
      }

      const eventPart = await tx.eventPart.findUniqueOrThrow({ where: { key: eventPartKey } });
      const totalComingPeople = await countComingPeople(tx);
      const totalSlots = computeTotalSlots(eventPart.durationMinutes, eventPart.avgSongSeconds);
      const quota = computePerPersonQuota(totalSlots, eventPart.coupleReservedCount, totalComingPeople);

      const existingCount = await tx.songPick.count({
        where: { eventPartId: eventPart.id, personId },
      });
      if (existingCount >= quota) {
        return { ok: false, reason: "QUOTA_FULL" } as const;
      }

      await tx.songPick.create({
        data: {
          eventPartId: eventPart.id,
          personId,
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
        where: { eventPartId: eventPart.id, personId: null },
      });
      if (existingCount >= eventPart.coupleReservedCount) {
        return { ok: false, reason: "QUOTA_FULL" } as const;
      }

      await tx.songPick.create({
        data: {
          eventPartId: eventPart.id,
          personId: null,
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
 * pick's own database id). When `asPersonId` is provided (the song-picking
 * page), only that person's own picks may be removed — admin callers omit it.
 */
export async function removePick(spotifyTrackId: string, asPersonId?: string): Promise<void> {
  const where = asPersonId ? { spotifyTrackId, personId: asPersonId } : { spotifyTrackId };
  await prisma.songPick.deleteMany({ where });
}

/** Frees every song a person had picked — only COMING people should hold reserved songs. */
export async function clearPersonPicks(personId: string): Promise<void> {
  await prisma.songPick.deleteMany({ where: { personId } });
}
