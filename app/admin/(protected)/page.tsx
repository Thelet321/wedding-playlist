import Link from "next/link";
import { prisma } from "@/lib/db";
import { countChildren, countComingChildren, countComingPeople, countInvitedPeople } from "@/lib/people";
import { getEventSettings } from "@/lib/settings";
import { computePerPersonQuota, computeTotalSlots } from "@/lib/songs/quota";
import { RegistrationToggle } from "./RegistrationToggle";
import { EventDetailsForm } from "./EventDetailsForm";

export const instant = false;

export default async function AdminDashboard() {
  const [parts, groupCount, totalInvitedPeople, totalComingPeople, children, comingChildren, eventSettings] =
    await Promise.all([
      prisma.eventPart.findMany({ orderBy: { order: "asc" }, include: { picks: true } }),
      prisma.group.count(),
      countInvitedPeople(),
      countComingPeople(),
      countChildren(),
      countComingChildren(),
      getEventSettings(),
    ]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gold-600">סקירת האירוע</h1>
        <p className="text-ink-muted">
          {groupCount} קבוצות, {totalInvitedPeople} אנשים{children > 0 && ` ו-${children} ילדים`} —{" "}
          <strong>{totalComingPeople}</strong> מגיעים כרגע
          {comingChildren > 0 && ` (+${comingChildren})`}
        </p>
      </div>

      <RegistrationToggle registrationOpen={eventSettings.registrationOpen} />

      <EventDetailsForm
        weddingDate={eventSettings.weddingDate}
        weddingTime={eventSettings.weddingTime}
        venueName={eventSettings.venueName}
        venueAddress={eventSettings.venueAddress}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {parts.map((part) => {
          const totalSlots = computeTotalSlots(part.durationMinutes, part.avgSongSeconds);
          const couplePicks = part.picks.filter((p) => p.personId === null).length;
          const peoplePicks = part.picks.filter((p) => p.personId !== null).length;
          const perPersonQuota = computePerPersonQuota(totalSlots, part.coupleReservedCount, totalComingPeople);

          return (
            <div key={part.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <h2 className="font-bold text-ink">{part.label}</h2>
              <dl className="mt-2 space-y-1 text-sm text-ink-muted">
                <Row label="משך" value={`${part.durationMinutes} דק'`} />
                <Row label='סה"כ שירים מתוכננים' value={totalSlots} />
                <Row label={`השירים שלנו (מתוך ${part.coupleReservedCount})`} value={couplePicks} />
                <Row label="מכסה לכל איש" value={totalComingPeople === 0 ? "—" : perPersonQuota} />
                <Row label='נבחרו ע"י אורחים' value={peoplePicks} />
              </dl>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/admin/parts" className="rounded-full bg-gold-400 px-5 py-2.5 font-semibold text-ink hover:bg-gold-300">
          חלקי האירוע
        </Link>
        <Link href="/admin/picks" className="rounded-full bg-blush-300 px-5 py-2.5 font-semibold text-ink hover:bg-blush-200">
          השירים שלנו
        </Link>
        <Link href="/admin/guests" className="rounded-full border border-gold-300 px-5 py-2.5 font-semibold text-ink hover:bg-gold-50">
          אורחים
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
