import Link from "next/link";
import { prisma } from "@/lib/db";
import { computeGuestQuota, computeTotalSlots } from "@/lib/songs/quota";

export const instant = false;

const STATUS_LABELS: Record<string, string> = {
  COMING: "מגיעים",
  MAYBE: "אולי",
  NOT_COMING: "לא מגיעים",
  PENDING: "לא ענו",
};

export default async function AdminDashboard() {
  const [parts, rsvpGroups] = await Promise.all([
    prisma.eventPart.findMany({ orderBy: { order: "asc" }, include: { picks: true } }),
    prisma.guest.groupBy({ by: ["rsvpStatus"], _count: true }),
  ]);

  const countByStatus = Object.fromEntries(rsvpGroups.map((g) => [g.rsvpStatus, g._count])) as Record<
    string,
    number
  >;
  const comingCount = countByStatus.COMING ?? 0;
  const totalGuests = rsvpGroups.reduce((sum, g) => sum + g._count, 0);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gold-600">סקירת האירוע</h1>
        <p className="text-ink-muted">
          סה&quot;כ {totalGuests} אורחים עם לינק אישי —{" "}
          {(["COMING", "MAYBE", "NOT_COMING", "PENDING"] as const)
            .map((status) => `${STATUS_LABELS[status]}: ${countByStatus[status] ?? 0}`)
            .join(" · ")}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {parts.map((part) => {
          const totalSlots = computeTotalSlots(part.durationMinutes, part.avgSongSeconds);
          const couplePicks = part.picks.filter((p) => p.guestId === null).length;
          const guestPicks = part.picks.filter((p) => p.guestId !== null).length;
          const guestQuota = computeGuestQuota(totalSlots, part.coupleReservedCount, comingCount);

          return (
            <div key={part.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <h2 className="font-bold text-ink">{part.label}</h2>
              <dl className="mt-2 space-y-1 text-sm text-ink-muted">
                <Row label="משך" value={`${part.durationMinutes} דק'`} />
                <Row label='סה"כ שירים מתוכננים' value={totalSlots} />
                <Row label={`השירים שלנו (מתוך ${part.coupleReservedCount})`} value={couplePicks} />
                <Row label="מכסה לכל אורח מגיע" value={comingCount === 0 ? "—" : guestQuota} />
                <Row label='נבחרו ע"י אורחים' value={guestPicks} />
              </dl>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/admin/parts" className="rounded-full bg-gold-400 px-5 py-2.5 font-semibold text-ink hover:bg-gold-300">
          הגדרת זמנים לחלקי האירוע
        </Link>
        <Link href="/admin/picks" className="rounded-full bg-blush-300 px-5 py-2.5 font-semibold text-ink hover:bg-blush-200">
          השירים שלנו
        </Link>
        <Link href="/admin/guests" className="rounded-full border border-gold-300 px-5 py-2.5 font-semibold text-ink hover:bg-gold-50">
          ניהול אורחים, אישורי הגעה ותזכורות
        </Link>
        <Link href="/admin/playlist" className="rounded-full border border-gold-300 px-5 py-2.5 font-semibold text-ink hover:bg-gold-50">
          הפלייליסט הסופי
        </Link>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between gap-2">
      <dt>{label}</dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  );
}
