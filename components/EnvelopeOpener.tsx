"use client";

import { useEffect, useState } from "react";

type Stage = "closed" | "opening" | "revealed" | "done";

// Wraps the homepage: a full-screen closed envelope sits over it until
// tapped, then the flap opens and the envelope fades away to reveal the page
// underneath — the page itself is already mounted the whole time, just
// covered, so there's no flash of empty content once the envelope is gone.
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
      const t = setTimeout(() => setStage("revealed"), reducedMotion ? 0 : 900);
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
          className={`fixed inset-0 z-50 overflow-hidden transition-opacity duration-500 ${
            stage === "revealed" ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
          style={{
            background:
              "radial-gradient(circle at 25% 15%, #fffaf0 0%, transparent 45%), radial-gradient(circle at 80% 85%, #e7c98e 0%, transparent 55%), linear-gradient(160deg, #fbf4e8 0%, #f3e2c2 55%, #e7c98e 100%)",
          }}
        >
          <button
            type="button"
            onClick={handleOpen}
            aria-label="פתיחת ההזמנה"
            className="group relative flex h-full w-full flex-col items-center justify-center"
            style={{ perspective: "1800px" }}
          >
            {/* decorative frame, centered */}
            <div
              className="relative flex h-[78%] w-[86%] max-w-sm flex-col items-center justify-end overflow-hidden rounded-[2rem] border-2 border-gold-300/70 shadow-2xl"
              style={{
                background:
                  "radial-gradient(circle at 30% 10%, #fffdf9 0%, transparent 50%), linear-gradient(170deg, #fffdf9 0%, #f3e2c2 100%)",
                boxShadow: "inset 0 0 0 6px rgba(255,255,255,0.5), inset 0 0 40px rgba(143,88,38,0.12), 0 20px 60px rgba(60,47,42,0.25)",
              }}
            >
              {/* inner hairline frame, Judaica-style double border */}
              <div className="pointer-events-none absolute inset-3 rounded-[1.5rem] border border-gold-400/60" />

              {/* card content, rises into view as the flap opens */}
              <div
                className="relative z-10 flex flex-1 flex-col items-center justify-center gap-3 px-6 pb-10 text-center transition-transform duration-700 ease-out"
                style={{ transform: stage === "closed" ? "translateY(0)" : "translateY(-2rem)" }}
              >
                <span className="text-xs tracking-[0.3em] text-gold-600">בעזרת השם</span>
                <span className="font-display text-4xl font-bold text-ink">יותם&thinsp;&amp;&thinsp;תכלת</span>
                <span className="text-sm text-ink-muted">מוזמנים/ות לחגוג איתנו</span>
              </div>

              {/* flap, folds open like a lid, filling the top of the frame */}
              <div
                className="absolute inset-x-0 top-0 h-1/2"
                style={{
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                  transformOrigin: "top center",
                  backfaceVisibility: "hidden",
                  transition: "transform 900ms cubic-bezier(0.65, 0, 0.35, 1)",
                  transform: stage === "closed" ? "rotateX(0deg)" : "rotateX(-150deg)",
                  background:
                    "radial-gradient(circle at 50% 0%, #fffdf9 0%, transparent 55%), linear-gradient(175deg, #f3e2c2 0%, #d9ad5e 100%)",
                  boxShadow: "inset 0 -10px 20px rgba(143,88,38,0.15)",
                }}
              />

              {/* wax seal, large and ornate */}
              <div
                className={`absolute left-1/2 top-[50%] z-20 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-all duration-500 sm:h-28 sm:w-28 ${
                  stage === "closed" ? "scale-100 opacity-100" : "scale-75 opacity-0"
                }`}
                style={{
                  background: "radial-gradient(circle at 35% 30%, #c97e73 0%, #913c47 60%, #702e37 100%)",
                  boxShadow:
                    "inset 0 3px 6px rgba(255,255,255,0.35), inset 0 -4px 8px rgba(0,0,0,0.35), 0 6px 16px rgba(60,47,42,0.4)",
                }}
              >
                <div className="flex h-[78%] w-[78%] items-center justify-center rounded-full border border-blush-100/40">
                  <span className="font-display text-2xl font-black tracking-tight text-blush-50 sm:text-3xl">
                    י&amp;ת
                  </span>
                </div>
              </div>
            </div>

            <span className="relative z-10 mt-6 animate-pulse text-sm font-medium tracking-wide text-ink-muted">
              לחצו לפתיחה
            </span>
          </button>
        </div>
      )}
    </>
  );
}
