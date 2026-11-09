"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CountdownTimer } from "./CountdownTimer";

// TODO: תאריך אמיתי של החתונה — זה כרגע תאריך placeholder.
const WEDDING_DATE = new Date("2026-12-01T19:00:00+02:00");

const PHOTO_SLOTS = [
  // מוזז כלפי מעלה כדי להראות הרבה יותר עננים ומעט מאוד רצפה/אדמה למטה.
  { src: "/photos/01-walking.jpg", position: "center 15%" },
  { src: "/photos/07-memorial.jpg", position: "center" },
  { src: "/photos/03-passage.jpg", position: "center" },
  { src: "/photos/04-view.jpg", position: "center" },
];

interface Section {
  id: string;
  photoIndex: number;
  content: React.ReactNode;
}

export function HomeHero() {
  const [activePhoto, setActivePhoto] = useState(0);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);

  const sections: Section[] = [
    {
      id: "intro",
      photoIndex: 0,
      content: (
        <div className="space-y-2 text-center">
          <p className="text-sm tracking-widest text-ink-muted">01.12.2026</p>
          <h1 className="text-4xl font-bold text-ink">יותם&thinsp;&amp;&thinsp;תכלת</h1>
        </div>
      ),
    },
    {
      id: "countdown",
      photoIndex: 1,
      content: (
        <div className="space-y-4">
          <h2 className="text-center text-2xl font-bold text-ink">סופרים את הימים</h2>
          <p className="text-center text-sm text-ink-muted">עוד רגע קטן ואנחנו שם</p>
          <CountdownTimer target={WEDDING_DATE} />
        </div>
      ),
    },
    {
      id: "letter",
      photoIndex: 2,
      content: (
        <div className="space-y-3 text-center text-ink-muted">
          <h2 className="text-2xl font-bold text-ink">משפחה וחברים אהובים שלנו,</h2>
          <p>אנחנו שמחים ונרגשים להזמין אתכם לחגוג איתנו את היום המאושר בחיינו.</p>
          <p>מחכים ומצפים לראותכם!</p>
          <p className="font-semibold text-ink">אוהבים, יותם ותכלת</p>
        </div>
      ),
    },
    {
      id: "event",
      photoIndex: 3,
      content: (
        <div className="space-y-3 text-center">
          <h2 className="text-2xl font-bold text-ink">האירוע</h2>
          <p className="text-ink-muted">פרטי המיקום והשעה יתעדכנו כאן בקרוב.</p>
          <p className="text-sm text-ink-muted">
            אישור הגעה מתבצע דרך הלינק האישי שנשלח לכם בוואטסאפ — לא צריך לחפש את עצמכם כאן.
          </p>
          <Link href="/admin" className="inline-block text-sm text-gold-600 underline">
            כניסת ניהול
          </Link>
        </div>
      ),
    },
  ];

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const index = sectionRefs.current.findIndex((el) => el === entry.target);
            if (index !== -1) setActivePhoto(sections[index].photoIndex);
          }
        }
      },
      { threshold: 0.5 },
    );
    for (const el of sectionRefs.current) {
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex min-h-screen flex-col-reverse lg:flex-row">
      {/* התמונה — ימין (ראשונה ב-DOM, ובכיוון RTL זה הימין) */}
      <div className="relative h-[60vh] w-full overflow-hidden lg:sticky lg:top-0 lg:h-screen lg:w-3/5">
        {PHOTO_SLOTS.map((slot, i) => (
          <div
            key={i}
            className={`absolute inset-0 transition-opacity duration-700 ${
              activePhoto === i ? "opacity-100" : "opacity-0"
            }`}
          >
            <Image
              src={slot.src}
              alt=""
              fill
              priority={i === 0}
              sizes="60vw"
              className="object-cover"
              style={{ objectPosition: slot.position }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          </div>
        ))}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6 text-white">
          <span className="text-sm">RSVP</span>
          <span className="text-lg font-bold">יותם &amp; תכלת</span>
        </div>
      </div>

      {/* הטקסט הגולל — שמאל */}
      <div className="w-full bg-gold-50 lg:w-2/5">
        {sections.map((section, i) => (
          <section
            key={section.id}
            ref={(el) => {
              sectionRefs.current[i] = el;
            }}
            className="flex min-h-[80vh] flex-col items-center justify-center px-8 py-12"
          >
            {section.content}
          </section>
        ))}
      </div>
    </div>
  );
}
