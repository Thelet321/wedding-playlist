"use client";

import { useEffect, useRef, useState, useTransition } from "react";

interface SearchTrack {
  id: string;
  name: string;
  artistName: string;
  durationMs: number;
  albumArtUrl: string | null;
  taken: boolean;
}

interface Pick {
  id: string;
  trackName: string;
  artistName: string;
  durationMs: number;
}

type AddResult =
  | { ok: true }
  | { ok: false; reason: "ALREADY_TAKEN" | "QUOTA_FULL" | "NOT_CONFIRMED" | "SONGS_NOT_OPEN_YET" };

function formatDuration(ms: number): string {
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function SongSearch({
  addAction,
  removeAction,
  initialPicks,
  quota,
  canEdit = true,
}: {
  addAction: (track: { id: string; name: string; artistName: string; durationMs: number; albumArtUrl: string | null }) => Promise<AddResult>;
  removeAction: (pickId: string) => Promise<void>;
  initialPicks: Pick[];
  quota: number;
  canEdit?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchTrack[]>([]);
  const [picks, setPicks] = useState<Pick[]>(initialPicks);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const quotaReached = picks.length >= quota;

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      const trimmed = query.trim();
      if (!trimmed) {
        setResults([]);
        return;
      }
      const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
      if (res.ok) {
        setResults(await res.json());
      }
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  function handleAdd(track: SearchTrack) {
    setMessage(null);
    startTransition(async () => {
      const result = await addAction(track);
      if (result.ok) {
        setPicks((prev) => [
          ...prev,
          { id: track.id, trackName: track.name, artistName: track.artistName, durationMs: track.durationMs },
        ]);
        setResults((prev) => prev.map((t) => (t.id === track.id ? { ...t, taken: true } : t)));
      } else if (result.reason === "ALREADY_TAKEN") {
        setMessage(`השיר "${track.name}" נבחר כבר — בחר/י שיר אחר.`);
        setResults((prev) => prev.map((t) => (t.id === track.id ? { ...t, taken: true } : t)));
      } else if (result.reason === "NOT_CONFIRMED") {
        setMessage("צריך לאשר הגעה לפני בחירת שירים.");
      } else if (result.reason === "SONGS_NOT_OPEN_YET") {
        setMessage("בחירת השירים עדיין לא נפתחה.");
      } else {
        setMessage("הגעת למכסת השירים שלך לחלק הזה.");
      }
    });
  }

  function handleRemove(pickId: string) {
    setMessage(null);
    startTransition(async () => {
      await removeAction(pickId);
      setPicks((prev) => prev.filter((p) => p.id !== pickId));
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {picks.map((pick) => (
          <span
            key={pick.id}
            className="flex items-center gap-2 rounded-full bg-gold-100 px-3 py-1 text-sm text-ink"
          >
            {pick.trackName} — {pick.artistName}
            {canEdit && (
              <button
                type="button"
                onClick={() => handleRemove(pick.id)}
                className="text-ink-muted hover:text-blush-500"
                aria-label="הסרה"
              >
                ✕
              </button>
            )}
          </span>
        ))}
      </div>

      <p className="text-sm text-ink-muted">
        {quotaReached ? "המכסה שלך מולאה — אפשר להסיר שיר ולבחור אחר." : `נבחרו ${picks.length} מתוך ${quota}.`}
      </p>

      {!quotaReached && canEdit && (
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="חיפוש שיר או אמן…"
          className="w-full rounded-xl border border-zinc-200 p-2.5"
        />
      )}

      {message && <p className="text-sm text-blush-600">{message}</p>}

      {!quotaReached && results.length > 0 && (
        <ul className="flex flex-col gap-1">
          {results.map((track) => (
            <li
              key={track.id}
              className="flex items-center justify-between gap-2 rounded-xl bg-white p-2.5 shadow-sm"
            >
              <div className="text-sm text-ink">
                <span className="font-medium">{track.name}</span>{" "}
                <span className="text-ink-muted">— {track.artistName}</span>{" "}
                <span className="text-ink-muted">({formatDuration(track.durationMs)})</span>
              </div>
              {track.taken ? (
                <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs text-ink-muted">נבחר כבר</span>
              ) : (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleAdd(track)}
                  className="rounded-full bg-gold-400 px-3 py-1 text-xs font-semibold text-ink disabled:opacity-50"
                >
                  הוספה
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
