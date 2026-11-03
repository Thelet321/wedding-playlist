import { prisma } from "@/lib/db";
import { CopyButton } from "@/components/CopyButton";

export const instant = false;

function formatDuration(ms: number): string {
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export default async function PlaylistPage() {
  const parts = await prisma.eventPart.findMany({
    orderBy: { order: "asc" },
    include: {
      picks: {
        include: { person: true },
        // Couple picks first (personId null sorts first), then everyone
        // else's picks in the order they were chosen.
        orderBy: [{ personId: "asc" }, { createdAt: "asc" }],
      },
    },
  });

  const fullText = parts
    .map((part) => {
      const lines = part.picks.map(
        (pick, i) =>
          `${i + 1}. ${pick.trackName} — ${pick.artistName} (${formatDuration(pick.durationMs)}) — ${pick.person?.name ?? "אנחנו"}`,
      );
      const totalMs = part.picks.reduce((sum, p) => sum + p.durationMs, 0);
      return [
        `${part.label} (${part.durationMinutes} דק' מתוכננות)`,
        ...lines,
        `סה"כ: ${part.picks.length} שירים, ${formatDuration(totalMs)} דקות`,
        "",
      ].join("\n");
    })
    .join("\n");

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gold-600">הפלייליסט הסופי</h1>
          <p className="text-ink-muted">
            מוכן להעלאה ל-Spotify (יוצרים פלייליסט חדש ומחפשים כל שיר), או להעביר ל-DJ.
          </p>
        </div>
        <CopyButton text={fullText} label="העתקת כל הפלייליסט" />
      </div>

      {parts.map((part) => {
        const totalMs = part.picks.reduce((sum, p) => sum + p.durationMs, 0);
        return (
          <section key={part.id} className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="text-lg font-bold text-ink">
              {part.label} <span className="text-sm text-ink-muted">({part.durationMinutes} דק&apos; מתוכננות)</span>
            </h2>
            {part.picks.length === 0 ? (
              <p className="text-sm text-ink-muted">עדיין אין שירים.</p>
            ) : (
              <ol className="list-inside list-decimal space-y-1 text-sm text-ink">
                {part.picks.map((pick) => (
                  <li key={pick.id}>
                    {pick.trackName} — {pick.artistName}{" "}
                    <span className="text-ink-muted">
                      ({formatDuration(pick.durationMs)}) · {pick.person?.name ?? "אנחנו"}
                    </span>
                  </li>
                ))}
              </ol>
            )}
            <p className="text-sm text-ink-muted">
              סה&quot;כ {part.picks.length} שירים, {formatDuration(totalMs)} דקות
            </p>
          </section>
        );
      })}
    </div>
  );
}
