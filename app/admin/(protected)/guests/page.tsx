import { prisma } from "@/lib/db";
import { countComingGuests, needsRsvpReminder } from "@/lib/guests";
import { computeGuestQuota, computeTotalSlots } from "@/lib/songs/quota";
import { AddGuestForm } from "./AddGuestForm";
import { GuestRow } from "./GuestRow";

export const instant = false;

// "כל כמה זמן שואלים שוב" — how long to wait before a PENDING/MAYBE guest
// is surfaced again as needing a nudge. Not exposed as a setting yet; just
// change this constant if the couple wants a different cadence.
const REMINDER_THRESHOLD_DAYS = 3;

export default async function GuestsPage() {
  const [guests, parts, comingCount] = await Promise.all([
    prisma.guest.findMany({ orderBy: { createdAt: "asc" }, include: { picks: { include: { eventPart: true } } } }),
    prisma.eventPart.findMany({ orderBy: { order: "asc" } }),
    countComingGuests(),
  ]);

  const quotaByPartId = new Map(
    parts.map((part) => {
      const totalSlots = computeTotalSlots(part.durationMinutes, part.avgSongSeconds);
      return [part.id, computeGuestQuota(totalSlots, part.coupleReservedCount, comingCount)];
    }),
  );

  const needsNudge = guests.filter((guest) => needsRsvpReminder(guest, REMINDER_THRESHOLD_DAYS));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gold-600">אורחים, אישורי הגעה ותזכורות</h1>
        <p className="text-ink-muted">כל אורח/ת מקבל/ת לינק אישי לאישור הגעה ובחירת שירים.</p>
      </div>

      <AddGuestForm />

      {needsNudge.length > 0 && (
        <div className="space-y-2 rounded-2xl bg-blush-50 p-4">
          <h2 className="font-bold text-ink">
            {needsNudge.length} אורחים שלא ענו/לא ענו סופית — כדאי לשלוח הזמנה או תזכורת
          </h2>
          <ul className="space-y-1 text-sm text-ink">
            {needsNudge.map((guest) => (
              <li key={guest.id}>{guest.name}</li>
            ))}
          </ul>
          <p className="text-xs text-ink-muted">(כפתור השליחה נמצא בשורה של כל אורח/ת בטבלה למטה)</p>
        </div>
      )}

      {guests.length === 0 ? (
        <p className="text-ink-muted">עדיין לא נוספו אורחים.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white p-4 shadow-sm">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-gold-200 text-ink-muted">
                <th className="py-2 pe-3 text-start">שם</th>
                <th className="py-2 pe-3 text-start">טלפון</th>
                <th className="py-2 pe-3 text-start">הגעה</th>
                <th className="py-2 pe-3 text-start">בחירות</th>
                <th className="py-2 pe-3 text-start">הזמנה</th>
                <th className="py-2 pe-3 text-start">לינק</th>
                <th className="py-2 text-start"></th>
              </tr>
            </thead>
            <tbody>
              {guests.map((guest) => {
                const summary =
                  guest.rsvpStatus === "COMING"
                    ? parts
                        .map((part) => {
                          const count = guest.picks.filter((p) => p.eventPartId === part.id).length;
                          return `${part.label}: ${count}/${quotaByPartId.get(part.id) ?? 0}`;
                        })
                        .join(" · ")
                    : "—";
                return <GuestRow key={guest.id} guest={guest} pickSummary={summary} />;
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
