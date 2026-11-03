import { prisma } from "@/lib/db";
import { countComingPeople } from "@/lib/people";
import { PartForm } from "./PartForm";

export const instant = false;

export default async function PartsPage() {
  const [parts, totalComingPeople] = await Promise.all([
    prisma.eventPart.findMany({ orderBy: { order: "asc" } }),
    countComingPeople(),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gold-600">חלקי האירוע והזמנים</h1>
        <p className="text-ink-muted">
          כמה זמן מתוכנן לכל חלק, ואורך שיר ממוצע משפיעים על כמה שירים נכנסים — ומכאן נגזרת המכסה לכל איש
          שמסומן כמגיע, בין אם זה ראש המשפחה או בן משפחה עם הלינק האישי שלו.
        </p>
      </div>
      <div className="grid gap-4">
        {parts.map((part) => (
          <PartForm key={part.id} part={part} totalComingPeople={totalComingPeople} />
        ))}
      </div>
    </div>
  );
}
