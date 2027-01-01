import { prisma } from "@/lib/db";
import { SongSearch } from "@/components/SongSearch";
import { getSession } from "@/lib/auth/session";
import { addCouplePickAction, removeCouplePickAction } from "./actions";

export const instant = false;

export default async function PicksPage() {
  const [parts, session] = await Promise.all([
    prisma.eventPart.findMany({
      orderBy: { order: "asc" },
      include: { picks: { where: { personId: null } } },
    }),
    getSession(),
  ]);
  const canEdit = session.role !== "VIEWER";

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gold-600">השירים שלנו</h1>
        <p className="text-ink-muted">השירים שאתם בוחרים בעצמכם לכל חלק באירוע.</p>
      </div>

      {parts.map((part) => (
        <section key={part.id} className="space-y-2">
          <h2 className="text-lg font-bold text-ink">{part.label}</h2>
          <SongSearch
            addAction={addCouplePickAction.bind(null, part.key)}
            removeAction={removeCouplePickAction}
            initialPicks={part.picks.map((pick) => ({
              id: pick.spotifyTrackId,
              trackName: pick.trackName,
              artistName: pick.artistName,
              durationMs: pick.durationMs,
            }))}
            quota={part.coupleReservedCount}
            canEdit={canEdit}
          />
        </section>
      ))}
    </div>
  );
}
