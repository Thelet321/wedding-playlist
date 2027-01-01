"use server";

import { getSession } from "@/lib/auth/session";
import { setEventDetails, setRegistrationOpen } from "@/lib/settings";
import { revalidatePath } from "next/cache";

async function assertAdmin() {
  const session = await getSession();
  if (!session.isAdmin || session.role === "VIEWER") {
    throw new Error("UNAUTHORIZED");
  }
}

export async function closeRegistrationAction(): Promise<void> {
  await assertAdmin();
  await setRegistrationOpen(false);
  revalidatePath("/admin");
  revalidatePath("/g/[token]", "page");
}

export async function openRegistrationAction(): Promise<void> {
  await assertAdmin();
  await setRegistrationOpen(true);
  revalidatePath("/admin");
  revalidatePath("/g/[token]", "page");
}

export interface EventDetailsState {
  error?: string;
  success?: boolean;
}

export async function updateEventDetailsAction(
  _prevState: EventDetailsState,
  formData: FormData,
): Promise<EventDetailsState> {
  await assertAdmin();

  const weddingDate = String(formData.get("weddingDate") ?? "").trim();
  const weddingTime = String(formData.get("weddingTime") ?? "").trim();
  const venueName = String(formData.get("venueName") ?? "").trim();
  const venueAddress = String(formData.get("venueAddress") ?? "").trim();

  if (weddingDate && !/^\d{4}-\d{2}-\d{2}$/.test(weddingDate)) {
    return { error: "תאריך לא תקין" };
  }
  if (weddingTime && !/^\d{2}:\d{2}$/.test(weddingTime)) {
    return { error: "שעה לא תקינה" };
  }

  await setEventDetails({
    weddingDate: weddingDate || null,
    weddingTime: weddingTime || null,
    venueName: venueName || null,
    venueAddress: venueAddress || null,
  });
  revalidatePath("/admin");
  revalidatePath("/");
  return { success: true };
}
