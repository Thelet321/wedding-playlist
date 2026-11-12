"use client";

import { useEffect, useState } from "react";

type Stage = "closed" | "opening" | "revealed" | "done";

// Wraps the homepage: a closed envelope sits over it until tapped, then the
// flap opens and the envelope fades away to reveal the page underneath —
// the page itself is already mounted the whole time, just covered, so there's
// no flash of empty content once the envelope is gone.
export function EnvelopeOpener({ children }: { children: React.ReactNode }) {
  const [stage, setStage] = useState<Stage>("closed");
  // Only affects setTimeout delays below, never rendered markup, so a
  // server/client mismatch here (window isn't available during SSR) can't
  // cause a hydration mismatch.
  const [reducedMotion] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false,
  );

  useEffect(() => {
    if (stage === "opening") {
      const t = setTimeout(() => setStage("revealed"), reducedMotion ? 0 : 700);
      return () => clearTimeout(t);
    }
    if (stage === "revealed") {
      const t = setTimeout(() => setStage("done"), reducedMotion ? 0 : 600);
      return () => clearTimeout(t);
    }
  }, [stage, reducedMotion]);

  function handleOpen() {
    if (stage === "closed") setStage("opening");
  }

  return (
    <>
      {children}
      {stage !== "done" && (
        <div
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-gold-50 transition-opacity duration-500 ${
            stage === "revealed" ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={handleOpen}
            aria-label="פתיחת ההזמנה"
            className="group relative h-48 w-64 sm:h-56 sm:w-72"
            style={{ perspective: "1200px" }}
          >
            {/* envelope body */}
            <div className="absolute inset-0 rounded-sm border border-gold-300 bg-card shadow-xl" />

            {/* card peeking out from inside, rises a bit once opening starts */}
            <div
              className="absolute inset-x-3 top-3 flex h-[70%] flex-col items-center justify-center gap-1 rounded-sm bg-gold-50 px-2 text-center shadow-sm transition-transform duration-700 ease-out"
              style={{ transform: stage === "closed" ? "translateY(0)" : "translateY(-1.5rem)" }}
            >
              <span className="font-display text-lg text-ink">יותם&thinsp;&amp;&thinsp;תכלת</span>
              <span className="text-xs text-ink-muted">מוזמנים/ות לחגוג איתנו</span>
            </div>

            {/* flap, folds open like a lid */}
            <div
              className="absolute inset-x-0 top-0 h-1/2 bg-gold-200 shadow-sm transition-transform duration-700 ease-in-out"
              style={{
                clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                transformOrigin: "top center",
                backfaceVisibility: "hidden",
                transform: stage === "closed" ? "rotateX(0deg)" : "rotateX(-150deg)",
              }}
            />

            {/* wax-seal tap target */}
            <div
              className={`absolute left-1/2 top-[36%] flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full bg-blush-400 text-sm font-semibold text-white shadow transition-opacity duration-300 group-hover:bg-blush-500 ${
                stage === "closed" ? "opacity-100" : "opacity-0"
              }`}
            >
              י&amp;ת
            </div>
          </button>
          <span className="animate-pulse text-sm font-medium text-ink-muted">לחצו לפתיחה</span>
        </div>
      )}
    </>
  );
}
