import { cookies } from "next/headers";
import { getIronSession, type IronSession } from "iron-session";

export type AdminRole = "ADMIN" | "VIEWER";

export interface SessionData {
  isAdmin?: boolean;
  adminId?: string;
  adminEmail?: string;
  // Absent means ADMIN — sessions created before this field existed must
  // keep full access rather than suddenly becoming read-only.
  role?: AdminRole;
}

const sessionPassword = process.env.SESSION_SECRET;

if (!sessionPassword || sessionPassword.length < 32) {
  throw new Error(
    "SESSION_SECRET must be set in .env to a random string of at least 32 characters. " +
      'Generate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'base64\'))"',
  );
}

export const sessionOptions = {
  password: sessionPassword,
  cookieName: "wedding_playlist_admin_session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax" as const,
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
};

export async function getSession(): Promise<IronSession<SessionData>> {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionOptions);
}

export async function requireAdminSession(): Promise<IronSession<SessionData>> {
  const session = await getSession();
  if (!session.isAdmin) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}
