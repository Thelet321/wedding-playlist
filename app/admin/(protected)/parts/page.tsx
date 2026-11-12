import { prisma } from "@/lib/db";
import { PartForm } from "./PartForm";

export const instant = false;

export default async function PartsPage() {
  const parts = await prisma.eventPart.findMany({ orderBy: { order: "asc" } });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gold-600">חלקי האירוע והזמנים</h1>
        <p className="text-ink-muted">משך ואורך שיר ממוצע קובעים כמה שירים יש מקום לכלול בחלק הזה.</p>
      </div>
      <div className="grid gap-4">
        {parts.map((part) => (
          <PartForm key={part.id} part={part} />
        ))}
      </div>
    </div>
  );
}
