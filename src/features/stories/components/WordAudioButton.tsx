"use client";

import { useRef, useState } from "react";

function slugifyWord(word: string): string {
  return word
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

// Plays /audio/words/<slug>.mp3 directly. play() is called inside the click handler
// (no fetch/blob step first), which Chrome needs to allow sound.
export function WordAudioButton({ word }: { word: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [failed, setFailed] = useState(false);

  const slug = slugifyWord(word);
  const src = `/audio/words/${slug}.mp3`;

  function play() {
    if (!slug) return;

    let audio = audioRef.current;
    if (!audio || !audio.src.endsWith(src)) {
      audio = new Audio(src);
      audio.preload = "auto";
      audioRef.current = audio;
    }

    setFailed(false);
    audio.currentTime = 0;
    audio.play().catch((err: unknown) => {
      console.error("Audio Error:", err);
      setFailed(true);
    });
  }

  const label = failed
    ? `অডিও চালানো যায়নি: ${word}`
    : `Play pronunciation for ${word}`;

  return (
    <button
      type="button"
      onClick={play}
      aria-label={label}
      title={label}
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:text-accent"
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <path d="M11 5 6 9H2v6h4l5 4z" />
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      </svg>
    </button>
  );
}