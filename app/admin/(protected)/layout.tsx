import Link from "next/link";
import { redirect } from "next/navigation";
import { countChildren, countComingChildren, countComingPeople, countInvitedPeople } from "@/lib/people";
import { getSession } from "@/lib/auth/session";
import { logout } from "@/app/admin/login/actions";

// This is a low-traffic, single-user internal tool gated behind a session
// cookie read on every request — there's no static shell worth chasing here,
// so we opt out of Cache Components' "instant navigation" validation rather
// than restructure every page around Suspense/`use cache: private` for no
// real benefit. See node_modules/next/dist/docs/.../instant.md.
export const instant = false;

const NAV_LINKS = [
  { href: "/admin", label: "סקירה" },
  { href: "/admin/parts", label: "חלקי האירוע" },
  { href: "/admin/picks", label: "השירים שלנו" },
  { href: "/admin/guests", label: "אורחים" },
  { href: "/admin/playlist", label: "הפלייליסט הסופי" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session.isAdmin) {
    redirect("/admin/login");
  }

  const [totalInvitedPeople, totalComingPeople, childrenCount, comingChildren] = await Promise.all([
    countInvitedPeople(),
    countComingPeople(),
    countChildren(),
    countComingChildren(),
  ]);
  // Every entered child counts toward "invited," but only toward "coming"
  // once their own family has an actual COMING person — a child can't RSVP
  // on their own, so this isn't assumed the moment a number is entered.
  // Anyone (adult or child) whose own family explicitly declined drops out
  // of "invited" too, not just out of "coming" — see countInvitedPeople.
  const totalInvited = totalInvitedPeople + childrenCount;
  const totalComing = totalComingPeople + comingChildren;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gold-200 bg-white px-4 py-3">
        <nav className="flex flex-wrap gap-4 text-sm font-medium text-ink">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-gold-600">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3 text-sm text-ink-muted">
          <span className="font-semibold text-ink" title="מגיעים מתוך מוזמנים">
            {totalComing}/{totalInvited}
          </span>
          <span>{session.adminEmail}</span>
          <form action={logout}>
            <button type="submit" className="underline hover:text-gold-600">
              התנתקות
            </button>
          </form>
        </div>
      </header>
      <main className="flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
