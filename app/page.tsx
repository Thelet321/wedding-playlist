import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-3xl font-bold text-gold-600">🎵 פלייליסט לחתונה</h1>
      <p className="max-w-sm text-ink-muted">
        כל אורח בוחר שירים מהלינק האישי שלו. כניסת ניהול לחתן ולכלה בלינק הבא:
      </p>
      <Link
        href="/admin"
        className="rounded-full bg-gold-400 px-6 py-3 font-semibold text-ink shadow-sm hover:bg-gold-300"
      >
        כניסת ניהול
      </Link>
    </main>
  );
}
