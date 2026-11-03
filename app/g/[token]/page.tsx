import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { countComingPeople } from "@/lib/people";
import { getEventSettings } from "@/lib/settings";
import { computePerPersonQuota, computeTotalSlots } from "@/lib/songs/quota";
import { SongSearch } from "@/components/SongSearch";
import { GroupChecklist } from "@/components/GroupChecklist";
import {
  addPersonPickAction,
  removePersonPickAction,
  setComingStatusAction,
  removeMemberAction,
  addMemberAction,
} from "./actions";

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

  const [parts, totalComingPeople] = await Promise.all([
    songsOpen && isComing ? prisma.eventPart.findMany({ orderBy: { order: "asc" } }) : Promise.resolve([]),
    songsOpen && isComing ? countComingPeople() : Promise.resolve(0),
  ]);

  const otherGroupMembers = person.group.people.filter((p) => p.id !== person.id);

  return (
    <div className="mx-auto max-w-2xl space-y-8 px-4 py-8">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gold-600">היי {person.name}! 🎶</h1>
      </div>

      {registrationOpen ? (
        isHead ? (
          <GroupChecklist
            people={person.group.people}
            toggleAction={setComingStatusAction.bind(null, person.groupId)}
            removeAction={removeMemberAction.bind(null, person.groupId)}
            addMemberAction={addMemberAction.bind(null, person.groupId)}
          />
        ) : (
          <div className="rounded-2xl bg-gold-50 p-4 text-center text-sm text-ink-muted">
            ראש המשפחה שלכם מעדכן את רשימת ההגעה. הלינק האישי שלכם לבחירת שירים יהיה פעיל בקרוב — נשלח הודעה
            כשזה קורה.
          </div>
        )
      ) : (
        <>
          {!isComing && (
            <div className="rounded-2xl bg-blush-50 p-4 text-center text-sm text-ink-muted">
              מצטערים שלא תהיו איתנו, תודה שעניתם! 💛
            </div>
          )}

          {isComing && parts.length > 0 && (
            <>
              <p className="text-center text-ink-muted">בחרו שירים לחתונה — לכל חלק באירוע יש מכסה.</p>
              {parts.map((part) => {
                const totalSlots = computeTotalSlots(part.durationMinutes, part.avgSongSeconds);
                const quota = computePerPersonQuota(totalSlots, part.coupleReservedCount, totalComingPeople);
                const myPicks = person.picks.filter((p) => p.eventPartId === part.id);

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
                      quota={quota}
                    />
                  </section>
                );
              })}
            </>
          )}

          {isHead && (
            <div className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
              <h2 className="text-lg font-bold text-ink">הלינקים של שאר בני המשפחה</h2>
              <p className="text-sm text-ink-muted">
                כל אחד בוחר שירים בעצמו — שלחו לו את הלינק האישי שלו (לדוגמה בוואטסאפ).
              </p>
              <ul className="space-y-1 text-sm">
                {otherGroupMembers.map((member) => (
                  <li key={member.id} className="flex items-center gap-2">
                    <span className="text-ink">{member.name}</span>
                    {member.comingStatus === "COMING" ? (
                      <GroupMemberLink token={member.token} />
                    ) : (
                      <span className="text-ink-muted">לא מגיע/ה</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function GroupMemberLink({ token }: { token: string }) {
  return <span className="text-ink-muted">/g/{token}</span>;
}
