import { prisma } from "@/lib/db";
import { computeGuestQuota, computeTotalSlots } from "@/lib/songs/quota";
import { AddGuestForm } from "./AddGuestForm";
import { GuestRow } from "./GuestRow";

export const instant = false;

export default async function GuestsPage() {
  const [guests, parts, guestCount] = await Promise.all([
    prisma.guest.findMany({ orderBy: { createdAt: "asc" }, include: { picks: { include: { eventPart: true } } } }),
    prisma.eventPart.findMany({ orderBy: { order: "asc" } }),
    prisma.guest.count(),
  ]);

  const quotaByPartId = new Map(
    parts.map((part) => {
      const totalSlots = computeTotalSlots(part.durationMinutes, part.avgSongSeconds);
      return [part.id, computeGuestQuota(totalSlots, part.coupleReservedCount, guestCount)];
    }),
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gold-600">אורחים ולינקים אישיים</h1>
        <p className="text-ink-muted">כל אורח/ת מקבל/ת לינק אישי לבחירת שירים. שולחים את הלינק בוואטסאפ.</p>
      </div>

      <AddGuestForm />

      {guests.length === 0 ? (
        <p className="text-ink-muted">עדיין לא נוספו אורחים.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white p-4 shadow-sm">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-gold-200 text-ink-muted">
                <th className="py-2 pe-3 text-start">שם</th>
                <th className="py-2 pe-3 text-start">טלפון</th>
                <th className="py-2 pe-3 text-start">בחירות</th>
                <th className="py-2 pe-3 text-start">לינק</th>
                <th className="py-2 text-start"></th>
              </tr>
            </thead>
            <tbody>
              {guests.map((guest) => {
                const summary = parts
                  .map((part) => {
                    const count = guest.picks.filter((p) => p.eventPartId === part.id).length;
                    return `${part.label}: ${count}/${quotaByPartId.get(part.id) ?? 0}`;
                  })
                  .join(" · ");
                return <GuestRow key={guest.id} guest={guest} pickSummary={summary} />;
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
