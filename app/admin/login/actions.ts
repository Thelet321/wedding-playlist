"use server";

import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { getSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";

export interface LoginState {
  error?: string;
}

export async function login(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const admin = await prisma.adminUser.findUnique({ where: { email } });
  // Always run bcrypt.compare, even when no account matches — otherwise a
  // nonexistent email returns instantly while a real one takes bcrypt's
  // ~100-300ms, letting an attacker enumerate valid emails from timing.
  const isValid = await verifyPassword(password, admin?.passwordHash);

  if (!admin || !isValid) {
    return { error: "אימייל או סיסמה שגויים" };
  }

  const session = await getSession();
  session.isAdmin = true;
  session.adminId = admin.id;
  session.adminEmail = admin.email;
  session.role = admin.role === "VIEWER" ? "VIEWER" : "ADMIN";
  await session.save();

  redirect("/admin");
}

export async function logout(): Promise<void> {
  const session = await getSession();
  session.destroy();
  redirect("/admin/login");
}
