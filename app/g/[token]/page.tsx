import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { computeGuestQuota, computeTotalSlots } from "@/lib/songs/quota";
import { SongSearch } from "@/components/SongSearch";
import { addGuestPickAction, removeGuestPickAction } from "./actions";

export const instant = false;

export default async function GuestPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  const guest = await prisma.guest.findUnique({
    where: { token },
    include: { picks: true },
  });
  if (!guest) {
    notFound();
  }

  const [parts, guestCount] = await Promise.all([
    prisma.eventPart.findMany({ orderBy: { order: "asc" } }),
    prisma.guest.count(),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-8 px-4 py-8">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gold-600">היי {guest.name}! 🎶</h1>
        <p className="text-ink-muted">בחר/י שירים לחתונה — לכל חלק באירוע יש מכסת שירים.</p>
      </div>

      {parts.map((part) => {
        const totalSlots = computeTotalSlots(part.durationMinutes, part.avgSongSeconds);
        const quota = computeGuestQuota(totalSlots, part.coupleReservedCount, guestCount);
        const myPicks = guest.picks.filter((p) => p.eventPartId === part.id);

        return (
          <section key={part.id} className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="text-lg font-bold text-ink">{part.label}</h2>
            <SongSearch
              addAction={addGuestPickAction.bind(null, guest.id, part.key)}
              removeAction={removeGuestPickAction.bind(null, guest.id)}
              initialPicks={myPicks.map((pick) => ({
                id: pick.spotifyTrackId,
                trackName: pick.trackName,
                artistName: pick.artistName,
                durationMs: pick.durationMs,
              }))}
              quota={quota}
            />
          </section>
        );
      })}
    </div>
  );
}
