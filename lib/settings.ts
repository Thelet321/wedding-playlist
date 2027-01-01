import { prisma } from "@/lib/db";

const SETTINGS_ID = "singleton";

export interface EventSettings {
  registrationOpen: boolean;
  weddingDate: string | null;
  weddingTime: string | null;
  venueName: string | null;
  venueAddress: string | null;
}

/** Falls back to "open" if the row doesn't exist yet — no seed step required. */
export async function getEventSettings(): Promise<EventSettings> {
  const settings = await prisma.eventSettings.findUnique({ where: { id: SETTINGS_ID } });
  return {
    registrationOpen: settings?.registrationOpen ?? true,
    weddingDate: settings?.weddingDate ?? null,
    weddingTime: settings?.weddingTime ?? null,
    venueName: settings?.venueName ?? null,
    venueAddress: settings?.venueAddress ?? null,
  };
}

export async function setRegistrationOpen(open: boolean): Promise<void> {
  await prisma.eventSettings.upsert({
    where: { id: SETTINGS_ID },
    update: { registrationOpen: open },
    create: { id: SETTINGS_ID, registrationOpen: open },
  });
}

export async function setEventDetails(data: {
  weddingDate: string | null;
  weddingTime: string | null;
  venueName: string | null;
  venueAddress: string | null;
}): Promise<void> {
  await prisma.eventSettings.upsert({
    where: { id: SETTINGS_ID },
    update: data,
    create: { id: SETTINGS_ID, ...data },
  });
}
