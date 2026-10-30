import { prisma } from "@/lib/db";
import { countComingGuests } from "@/lib/guests";
import { PartForm } from "./PartForm";

export const instant = false;

export default async function PartsPage() {
  const [parts, guestCount] = await Promise.all([
    prisma.eventPart.findMany({ orderBy: { order: "asc" } }),
    countComingGuests(),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gold-600">חלקי האירוע והזמנים</h1>
        <p className="text-ink-muted">
          כמה זמן מתוכנן לכל חלק, ואורך שיר ממוצע משפיעים על כמה שירים נכנסים — ומכאן נגזרת המכסה שכל אורח
          מקבל. המכסה מתחלקת רק בין אורחים שאישרו הגעה.
        </p>
      </div>
      <div className="grid gap-4">
        {parts.map((part) => (
          <PartForm key={part.id} part={part} guestCount={guestCount} />
        ))}
      </div>
    </div>
  );
}
