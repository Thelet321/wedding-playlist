import type { NextRequest } from "next/server";
import { getSongProvider } from "@/lib/songs";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const tracks = await getSongProvider().search(q);

  const taken = await prisma.songPick.findMany({
    where: { spotifyTrackId: { in: tracks.map((t) => t.id) } },
    select: { spotifyTrackId: true },
  });
  const takenIds = new Set(taken.map((t) => t.spotifyTrackId));

  return Response.json(tracks.map((track) => ({ ...track, taken: takenIds.has(track.id) })));
}
