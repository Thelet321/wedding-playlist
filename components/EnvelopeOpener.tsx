"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

type Stage = "closed" | "playing" | "fading" | "done";

// How far into the clip the petals have fully opened onto the blank card —
// the rest of the 10s clip is just a static hold, so we cut away here
// instead of making every guest sit through it.
const REVEAL_CUTOFF_SECONDS = 4.6;

// Wraps the homepage: a full-screen photo of the real generated envelope
// sits over it until tapped, then plays the matching open-envelope video and
// fades away to reveal the page underneath — the page itself is already
// mounted the whole time, just covered, so there's no flash of empty
// content once the envelope is gone.
export function EnvelopeOpener({ children }: { children: React.ReactNode }) {
  const [stage, setStage] = useState<Stage>("closed");
  const videoRef = useRef<HTMLVideoElement>(null);
  // Only affects behavior below, never rendered markup, so a server/client
  // mismatch here (window isn't available during SSR) can't cause a
  // hydration mismatch.
  const [reducedMotion] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false,
  );

  useEffect(() => {
    if (stage === "fading") {
      const t = setTimeout(() => setStage("done"), 500);
      return () => clearTimeout(t);
    }
  }, [stage]);

  function handleOpen() {
    if (stage !== "closed") return;
    if (reducedMotion) {
      setStage("fading");
      return;
    }
    setStage("playing");
  }

  function handleTimeUpdate() {
    if (videoRef.current && videoRef.current.currentTime >= REVEAL_CUTOFF_SECONDS) {
      setStage("fading");
    }
  }

  return (
    <>
      {children}
      {stage !== "done" && (
        <button
          type="button"
          onClick={handleOpen}
          aria-label="פתיחת ההזמנה"
          className={`fixed inset-0 z-50 h-full w-full transition-opacity duration-500 ease-in ${
            stage === "fading" ? "opacity-0" : "opacity-100"
          }`}
        >
          {stage === "playing" ? (
            <video
              ref={videoRef}
              src="/envelope/opening.mp4"
              autoPlay
              muted
              playsInline
              onTimeUpdate={handleTimeUpdate}
              onEnded={() => setStage("fading")}
              onError={() => setStage("fading")}
              className="h-full w-full object-cover"
            />
          ) : (
            <>
              <Image src="/envelope/closed.webp" alt="מעטפת ההזמנה" fill priority className="object-cover" sizes="100vw" />
              <span className="absolute inset-x-0 bottom-10 text-center text-sm font-medium tracking-wide text-white/90 drop-shadow [text-shadow:0_1px_3px_rgba(0,0,0,0.5)] animate-pulse">
                לחצו לפתיחה
              </span>
            </>
          )}
        </button>
      )}
    </>
  );
}
