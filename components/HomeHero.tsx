"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CountdownTimer } from "./CountdownTimer";

// "YYYY-MM-DD" -> "DD.MM.YYYY"
function formatDateDisplay(isoDate: string): string {
  const [yyyy, mm, dd] = isoDate.split("-");
  return `${dd}.${mm}.${yyyy}`;
}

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

export function HomeHero({
  weddingDate,
  weddingTime,
  venueName,
  venueAddress,
}: {
  weddingDate: string | null;
  weddingTime: string | null;
  venueName: string | null;
  venueAddress: string | null;
}) {
  const [activePhoto, setActivePhoto] = useState(0);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);

  const weddingDateTime = weddingDate ? new Date(`${weddingDate}T${weddingTime || "12:00"}:00+02:00`) : null;

  const sections: Section[] = [
    {
      id: "intro",
      photoIndex: 0,
      content: (
        <div className="space-y-2 text-center">
          {weddingDate && <p className="text-sm tracking-widest text-ink-muted">{formatDateDisplay(weddingDate)}</p>}
          <h1 className="text-4xl font-bold text-ink">יותם&thinsp;&amp;&thinsp;תכלת</h1>
        </div>
      ),
    },
    ...(weddingDateTime
      ? [
          {
            id: "countdown",
            photoIndex: 1,
            content: (
              <div className="space-y-4">
                <h2 className="text-center text-2xl font-bold text-ink">סופרים את הימים</h2>
                <p className="text-center text-sm text-ink-muted">עוד רגע קטן ואנחנו שם</p>
                <CountdownTimer target={weddingDateTime} />
              </div>
            ),
          },
        ]
      : []),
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
          {weddingDate || weddingTime || venueName || venueAddress ? (
            <p className="text-ink-muted">
              {weddingDate && formatDateDisplay(weddingDate)}
              {weddingTime && `, בשעה ${weddingTime}`}
              {venueName && <><br />{venueName}</>}
              {venueAddress && <><br />{venueAddress}</>}
            </p>
          ) : (
            <p className="text-ink-muted">פרטי המיקום והשעה יתעדכנו כאן בקרוב.</p>
          )}
          <p className="text-sm text-ink-muted">קיבלתם לינק בוואטסאפ? זה הדרך הכי מהירה. אם לא —</p>
          <Link href="/find" className="inline-block text-sm text-gold-600 underline">
            מציאת הלינק שלי
          </Link>
          <br />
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
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* התמונה: בנייד זה fixed (לא sticky) כי לקופסה שלה עצמה אין "מקום
          לדבוק" — sticky צריך קונטיינר גבוה מהתוכן שלו כדי שיהיה טעם; עם
          fixed היא פשוט נשארת למעלה לאורך כל הגלילה. ה-z-index שלה גבוה
          מהטקסט (לא נמוך!) כי היא צריכה להישאר *מעל* הטקסט שגולל מתחתיה —
          אחרת הרקע האטום של הטקסט מכסה אותה ברגע שהוא גולל עד לשם. בדסקטופ
          זה חוזר ל-sticky הרגיל בתוך השורה, ששם יש לה "מקום" לדבוק כי
          העמודה השנייה גבוהה ממנה. */}
      <div className="fixed inset-x-0 top-0 z-20 h-[42vh] w-full overflow-hidden lg:sticky lg:inset-auto lg:top-0 lg:h-screen lg:w-3/5">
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
              sizes="(min-width: 1024px) 60vw, 100vw"
              className="object-cover"
              style={{ objectPosition: slot.position }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          </div>
        ))}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 text-white lg:p-6">
          <Link href="/find" className="text-sm underline">
            RSVP
          </Link>
          <span className="text-base font-bold lg:text-lg">יותם &amp; תכלת</span>
        </div>
      </div>

      {/* הטקסט הגולל — מתחת לתמונה ה-fixed (z-index נמוך יותר), עם ריפוד
          עליון בנייד בגובה התמונה כדי שהוא יתחיל בדיוק מתחתיה ולא מוסתר */}
      <div className="relative z-10 w-full rounded-t-3xl bg-gold-50 pt-[42vh] lg:z-auto lg:w-2/5 lg:rounded-none lg:pt-0">
        {sections.map((section, i) => (
          <section
            key={section.id}
            ref={(el) => {
              sectionRefs.current[i] = el;
            }}
            className="flex min-h-[60vh] flex-col items-center justify-center px-8 py-12 lg:min-h-[80vh]"
          >
            {section.content}
          </section>
        ))}
      </div>
    </div>
  );
}
