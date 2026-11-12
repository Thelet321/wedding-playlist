import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getEventSettings } from "@/lib/settings";
import { SongSearch } from "@/components/SongSearch";
import { GroupChecklist } from "@/components/GroupChecklist";
import { MemberLinksList } from "@/components/MemberLinksList";
import { addPersonPickAction, removePersonPickAction, saveChecklistAction } from "./actions";

export const instant = false;

export default async function GuestPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  const person = await prisma.person.findUnique({
    where: { token },
    include: { picks: true, group: { include: { people: true } } },
  });
  if (!person) {
    notFound();
  }

  const { registrationOpen } = await getEventSettings();
  const isHead = person.role === "HEAD";
  const songsOpen = !registrationOpen;
  const isComing = person.comingStatus === "COMING";

  const parts = songsOpen && isComing ? await prisma.eventPart.findMany({ orderBy: { order: "asc" } }) : [];

  const otherGroupMembers = person.group.people.filter((p) => p.id !== person.id);
  // One quota shared across every part — how many a person has already
  // picked anywhere, not per part, so the remaining budget is the same
  // number no matter which part's list it's being spent from.
  const totalPicksAcrossParts = person.picks.length;
  const remainingQuota = Math.max(0, person.pickQuota - totalPicksAcrossParts);

  return (
    <div className="mx-auto max-w-2xl space-y-8 px-4 py-8">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gold-600">היי {person.name}! 🎶</h1>
      </div>

      {registrationOpen ? (
        isHead ? (
          <GroupChecklist
            people={person.group.people}
            childrenCount={person.group.childrenCount}
            saveAction={saveChecklistAction.bind(null, person.groupId)}
          />
        ) : (
          <div className="rounded-2xl bg-gold-50 p-4 text-center text-sm text-ink-muted">
            ראש המשפחה מעדכן את ההגעה. הלינק שלכם יופעל בקרוב.
          </div>
        )
      ) : (
        <>
          {!isComing && (
            <div className="rounded-2xl bg-blush-50 p-4 text-center text-sm text-ink-muted">
              {person.comingStatus === "PENDING"
                ? "ההרשמה נסגרה ולא התקבלה ממך תשובה בזמן."
                : "מצטערים שלא תהיו איתנו, תודה שעניתם! 💛"}
            </div>
          )}

          {isComing && parts.length > 0 && (person.pickQuota === 0 ? (
            <div className="rounded-2xl bg-gold-50 p-4 text-center text-sm text-ink-muted">
              בשלב הזה אין לכם מכסת שירים לבחירה.
            </div>
          ) : (
            <>
              <p className="text-center text-ink-muted">
                נבחרו {totalPicksAcrossParts} מתוך {person.pickQuota} שירים (מכל החלקים ביחד).
              </p>
              {parts.map((part) => {
                const myPicks = person.picks.filter((p) => p.eventPartId === part.id);
                // Quota passed is "already picked in this part" + "remaining
                // overall" — matches SongSearch's own picks.length >= quota
                // check while still sharing one pool across every part.
                const quotaForThisPart = myPicks.length + remainingQuota;

                return (
                  <section key={part.id} className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
                    <h2 className="text-lg font-bold text-ink">{part.label}</h2>
                    <SongSearch
                      addAction={addPersonPickAction.bind(null, person.id, part.key)}
                      removeAction={removePersonPickAction.bind(null, person.id)}
                      initialPicks={myPicks.map((pick) => ({
                        id: pick.spotifyTrackId,
                        trackName: pick.trackName,
                        artistName: pick.artistName,
                        durationMs: pick.durationMs,
                      }))}
                      quota={quotaForThisPart}
                    />
                  </section>
                );
              })}
            </>
          ))}

          {isHead && (
            <div className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
              <h2 className="text-lg font-bold text-ink">הלינקים של שאר בני המשפחה</h2>
              <p className="text-sm text-ink-muted">למי שיש טלפון אפשר לשלוח את הלינק בוואטסאפ.</p>
              <MemberLinksList members={otherGroupMembers} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
