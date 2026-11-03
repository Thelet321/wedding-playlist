import { prisma } from "@/lib/db";

const SETTINGS_ID = "singleton";

export interface EventSettings {
  registrationOpen: boolean;
}

/** Falls back to "open" if the row doesn't exist yet — no seed step required. */
export async function getEventSettings(): Promise<EventSettings> {
  const settings = await prisma.eventSettings.findUnique({ where: { id: SETTINGS_ID } });
  return { registrationOpen: settings?.registrationOpen ?? true };
}

export async function setRegistrationOpen(open: boolean): Promise<void> {
  await prisma.eventSettings.upsert({
    where: { id: SETTINGS_ID },
    update: { registrationOpen: open },
    create: { id: SETTINGS_ID, registrationOpen: open },
  });
}
