import { prisma } from "@/lib/db";
import { countComingPeople, needsReminder } from "@/lib/people";
import { getEventSettings } from "@/lib/settings";
import { computePerPersonQuota, computeTotalSlots } from "@/lib/songs/quota";
import { AddGroupForm } from "./AddGroupForm";
import { GroupRow } from "./GroupRow";

export const instant = false;

// How long to wait before a head is surfaced again as needing a nudge.
// Not exposed as a setting yet; just change this constant if the couple
// wants a different cadence.
const REMINDER_THRESHOLD_DAYS = 3;

export default async function GuestsPage() {
  const [groups, parts, totalComingPeople, { registrationOpen }] = await Promise.all([
    prisma.group.findMany({
      orderBy: { createdAt: "asc" },
      include: { people: { include: { picks: true }, orderBy: { createdAt: "asc" } } },
    }),
    prisma.eventPart.findMany({ orderBy: { order: "asc" } }),
    countComingPeople(),
    getEventSettings(),
  ]);

  // A single flat per-person quota, summed across every part — displayed
  // per person inside each group's expanded row.
  const perPersonQuota = parts.reduce((sum, part) => {
    const totalSlots = computeTotalSlots(part.durationMinutes, part.avgSongSeconds);
    return sum + computePerPersonQuota(totalSlots, part.coupleReservedCount, totalComingPeople);
  }, 0);

  const addedByHeadTotal = groups.reduce(
    (sum, g) => sum + g.people.filter((p) => p.addedBy === "HEAD").length,
    0,
  );
  const needsNudge = groups
    .map((g) => g.people.find((p) => p.role === "HEAD")!)
    .filter((head) => needsReminder(head, REMINDER_THRESHOLD_DAYS));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gold-600">קבוצות, אישורי הגעה ותזכורות</h1>
        <p className="text-ink-muted">
          כל ראש משפחה מקבל לינק אישי לעדכון מי מגיע ומי לא, ולהוספת בני משפחה. תוספות שלא הזנתן בעצמכן
          מסומנות בצבע.
        </p>
      </div>

      <AddGroupForm />

      {addedByHeadTotal > 0 && (
        <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-700">
          {addedByHeadTotal} אנשים נוספו ע&quot;י ראשי משפחות (לא על ידכן) — לפתוח (▸) שורה בטבלה כדי לראות מי.
        </div>
      )}

      {needsNudge.length > 0 && (
        <div className="space-y-2 rounded-2xl bg-blush-50 p-4">
          <h2 className="font-bold text-ink">{needsNudge.length} ראשי משפחה שכדאי לשלוח להם הזמנה/תזכורת</h2>
          <ul className="space-y-1 text-sm text-ink">
            {needsNudge.map((head) => (
              <li key={head.id}>{head.name}</li>
            ))}
          </ul>
          <p className="text-xs text-ink-muted">(כפתור השליחה נמצא בשורה של כל קבוצה בטבלה למטה)</p>
        </div>
      )}

      {groups.length === 0 ? (
        <p className="text-ink-muted">עדיין לא נוספו קבוצות.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white p-4 shadow-sm">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-gold-200 text-ink-muted">
                <th className="py-2 pe-3 text-start">קבוצה</th>
                <th className="py-2 pe-3 text-start">טלפון ראש המשפחה</th>
                <th className="py-2 pe-3 text-start">הגעה</th>
                <th className="py-2 pe-3 text-start">בחירות</th>
                <th className="py-2 pe-3 text-start">הזמנה</th>
                <th className="py-2 pe-3 text-start">לינק</th>
                <th className="py-2 text-start"></th>
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <GroupRow
                  key={group.id}
                  group={{
                    id: group.id,
                    familyName: group.familyName,
                    people: group.people.map((p) => ({
                      id: p.id,
                      name: p.name,
                      phone: p.phone,
                      role: p.role,
                      comingStatus: p.comingStatus,
                      addedBy: p.addedBy,
                      lastReminderSentAt: p.lastReminderSentAt,
                      token: p.token,
                      pickCount: p.picks.length,
                    })),
                  }}
                  registrationOpen={registrationOpen}
                  perPersonQuota={registrationOpen ? null : perPersonQuota}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
