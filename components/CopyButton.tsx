"use client";

import { useState } from "react";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Best effort — clipboard access can fail in some browser contexts.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="rounded-full bg-gold-400 px-5 py-2 font-semibold text-ink hover:bg-gold-300"
    >
      {copied ? "הועתק ✓" : label}
    </button>
  );
}
