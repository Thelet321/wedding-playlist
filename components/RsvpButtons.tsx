"use client";

import { useState, useTransition } from "react";

type RsvpStatus = "PENDING" | "COMING" | "MAYBE" | "NOT_COMING";

const OPTIONS: { status: RsvpStatus; label: string; activeClass: string }[] = [
  { status: "COMING", label: "מגיע/ה 🎉", activeClass: "bg-gold-400" },
  { status: "MAYBE", label: "אולי", activeClass: "bg-blush-200" },
  { status: "NOT_COMING", label: "לא מגיע/ה", activeClass: "bg-zinc-300" },
];

export function RsvpButtons({
  initialStatus,
  setRsvpAction,
}: {
  initialStatus: RsvpStatus;
  setRsvpAction: (status: RsvpStatus) => Promise<void>;
}) {
  const [status, setStatus] = useState<RsvpStatus>(initialStatus);
  const [isPending, startTransition] = useTransition();

  function choose(next: RsvpStatus) {
    setStatus(next);
    startTransition(() => setRsvpAction(next));
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {OPTIONS.map((option) => (
        <button
          key={option.status}
          type="button"
          disabled={isPending}
          onClick={() => choose(option.status)}
          className={`rounded-full px-5 py-2 font-semibold text-ink transition disabled:opacity-50 ${
            status === option.status ? option.activeClass : "bg-white"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
