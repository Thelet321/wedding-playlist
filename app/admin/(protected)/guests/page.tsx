import { prisma } from "@/lib/db";
import { listGroupTags, summarizeByTag } from "@/lib/people";
import { getEventSettings } from "@/lib/settings";
import { AddGroupForm } from "./AddGroupForm";
import { GuestsTable } from "./GuestsTable";

export const instant = false;

export default async function GuestsPage() {
  const [groups, { registrationOpen }, allTags] = await Promise.all([
    prisma.group.findMany({
      orderBy: { createdAt: "asc" },
      include: { tag: true, people: { include: { picks: true }, orderBy: { createdAt: "asc" } } },
    }),
    getEventSettings(),
    listGroupTags(),
  ]);

  const addedByHeadTotal = groups.reduce(
    (sum, g) => sum + g.people.filter((p) => p.addedBy === "HEAD").length,
    0,
  );

  const tagSummary = summarizeByTag(groups);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gold-600">קבוצות, אישורי הגעה ותזכורות</h1>
        <p className="text-ink-muted">לכל ראש משפחה לינק אישי לעדכון הגעה והוספות.</p>
      </div>

      <AddGroupForm allTags={allTags} />

      {addedByHeadTotal > 0 && (
        <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-700">
          {addedByHeadTotal} נוספו ע&quot;י ראשי משפחות — לפתוח (▸) שורה לפרטים.
        </div>
      )}

      {groups.length === 0 ? (
        <p className="text-ink-muted">עדיין לא נוספו קבוצות.</p>
      ) : (
        <GuestsTable
          groups={groups.map((group) => ({
            id: group.id,
            childrenCount: group.childrenCount,
            tag: group.tag,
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
              pickQuota: p.pickQuota,
            })),
          }))}
          allTags={allTags}
          tagSummary={tagSummary}
          registrationOpen={registrationOpen}
        />
      )}
    </div>
  );
}
