import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { countComingGuests } from "@/lib/guests";
import { computeGuestQuota, computeTotalSlots } from "@/lib/songs/quota";
import { SongSearch } from "@/components/SongSearch";
import { RsvpButtons } from "@/components/RsvpButtons";
import { addGuestPickAction, removeGuestPickAction, setRsvpAction } from "./actions";

export const instant = false;

const STATUS_MESSAGE: Record<string, string> = {
  PENDING: "אנא סמנו אם תגיעו כדי להמשיך לבחירת שירים 🙂",
  MAYBE: "תודה! נשמח לתשובה ברורה בהמשך — אפשר לשנות בכל רגע.",
  NOT_COMING: "מצטערים שלא תהיו איתנו, תודה שעניתם! 💛",
};

export default async function GuestPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  const guest = await prisma.guest.findUnique({
    where: { token },
    include: { picks: true },
  });
  if (!guest) {
    notFound();
  }

  const isComing = guest.rsvpStatus === "COMING";

  const [parts, guestCount] = await Promise.all([
    isComing ? prisma.eventPart.findMany({ orderBy: { order: "asc" } }) : Promise.resolve([]),
    isComing ? countComingGuests() : Promise.resolve(0),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-8 px-4 py-8">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gold-600">היי {guest.name}! 🎶</h1>
        <p className="text-ink-muted">מגיעים לחתונה?</p>
      </div>

      <div className="space-y-3 rounded-2xl bg-gold-50 p-4 text-center">
        <RsvpButtons initialStatus={guest.rsvpStatus} setRsvpAction={setRsvpAction.bind(null, guest.id)} />
        {!isComing && <p className="text-sm text-ink-muted">{STATUS_MESSAGE[guest.rsvpStatus]}</p>}
      </div>

      {isComing && (
        <>
          <p className="text-center text-ink-muted">בחר/י שירים לחתונה — לכל חלק באירוע יש מכסת שירים.</p>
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
        </>
      )}
    </div>
  );
}
