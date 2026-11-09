"use client";

import { useEffect, useState } from "react";

function timeLeft(target: Date) {
  const diff = Math.max(0, target.getTime() - Date.now());
  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export function CountdownTimer({ target }: { target: Date }) {
  // Starts from a fixed zero state and only becomes real after mount, so
  // the server-rendered markup and the first client render always match —
  // ticking against "now" during SSR would mismatch by render time.
  const [left, setLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    // Deferred via setTimeout(0) rather than called directly here, so the
    // first real tick lands in its own callback instead of synchronously
    // inside the effect body.
    const kickoff = setTimeout(() => setLeft(timeLeft(target)), 0);
    const id = setInterval(() => setLeft(timeLeft(target)), 1000);
    return () => {
      clearTimeout(kickoff);
      clearInterval(id);
    };
  }, [target]);

  const boxes: { value: number; label: string }[] = [
    { value: left.days, label: "ימים" },
    { value: left.hours, label: "שעות" },
    { value: left.minutes, label: "דקות" },
    { value: left.seconds, label: "שניות" },
  ];

  return (
    <div className="grid grid-cols-4 gap-2">
      {boxes.map((box) => (
        <div key={box.label} className="rounded-xl bg-white px-2 py-3 text-center shadow-sm">
          <div className="text-xl font-bold text-ink">{box.value}</div>
          <div className="text-xs text-ink-muted">{box.label}</div>
        </div>
      ))}
    </div>
  );
}
