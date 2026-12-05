"use client";

import { setPraiseSoundOn, usePraiseSoundOn } from "../praise";

// Turns the praise sound after a correct answer on or off (remembered in this browser).
// The animation and message still show when the sound is off.
export function PraiseSoundToggle() {
  const on = usePraiseSoundOn();
  const label = on ? "প্রশংসার শব্দ চালু (বন্ধ করতে চাপুন)" : "প্রশংসার শব্দ বন্ধ (চালু করতে চাপুন)";

  return (
    <button
      type="button"
      onClick={() => setPraiseSoundOn(!on)}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
        on ? "border-accent text-accent" : "border-line text-ink-muted"
      } hover:border-accent hover:text-accent`}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
      >
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        {!on && <path d="M3 3l18 18" />}
      </svg>
    </button>
  );
}