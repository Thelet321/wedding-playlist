"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

type Stage = "closed" | "opening" | "done";

// Wraps the homepage: a full-screen photo of the real generated envelope
// sits over it until tapped, then zooms in and fades away to reveal the
// page underneath — the page itself is already mounted the whole time, just
// covered, so there's no flash of empty content once the envelope is gone.
export function EnvelopeOpener({ children }: { children: React.ReactNode }) {
  const [stage, setStage] = useState<Stage>("closed");
  // Only affects the setTimeout delay below, never rendered markup, so a
  // server/client mismatch here (window isn't available during SSR) can't
  // cause a hydration mismatch.
  const [reducedMotion] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false,
  );

  useEffect(() => {
    if (stage === "opening") {
      const t = setTimeout(() => setStage("done"), reducedMotion ? 0 : 700);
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
        <button
          type="button"
          onClick={handleOpen}
          aria-label="פתיחת ההזמנה"
          className={`fixed inset-0 z-50 h-full w-full transition-all duration-700 ease-in ${
            stage === "opening" ? "scale-110 opacity-0" : "scale-100 opacity-100"
          }`}
        >
          <Image src="/envelope/closed.webp" alt="מעטפת ההזמנה" fill priority className="object-cover" sizes="100vw" />
          <span className="absolute inset-x-0 bottom-10 text-center text-sm font-medium tracking-wide text-white/90 drop-shadow [text-shadow:0_1px_3px_rgba(0,0,0,0.5)] animate-pulse">
            לחצו לפתיחה
          </span>
        </button>
      )}
    </>
  );
}
