"use server";

import { getSession } from "@/lib/auth/session";
import { setRegistrationOpen } from "@/lib/settings";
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
