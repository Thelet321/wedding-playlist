import type { Metadata } from "next";
import { Frank_Ruhl_Libre, Heebo } from "next/font/google";
import "./globals.css";

const heebo = Heebo({
  variable: "--font-heebo",
  subsets: ["hebrew", "latin"],
});

// Headings only (see globals.css) — an elegant, organic serif with strong
// Hebrew glyphs, paired with Heebo for everything else (buttons, labels,
// body text) so the UI stays readable.
const frankRuhl = Frank_Ruhl_Libre({
  variable: "--font-frank-ruhl",
  subsets: ["hebrew", "latin"],
});

export const metadata: Metadata = {
  title: "פלייליסט לחתונה",
  description: "בוחרים שירים לחתונה - אורחים, חתן וכלה, בזמן אחד",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl" className={`${heebo.variable} ${frankRuhl.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-cream font-sans text-ink">{children}</body>
    </html>
  );
}
