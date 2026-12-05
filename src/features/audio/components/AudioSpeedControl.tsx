"use client";

import {
  DEFAULT_SPEED,
  MAX_SPEED,
  MIN_SPEED,
  SPEED_STEP,
  setAudioSpeed,
  useAudioSpeed,
} from "../speed";
import { PraiseSoundToggle } from "@/features/celebrate/components/PraiseSoundToggle";
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

// 0.85 -> "০.৮৫×", 1 -> "১×", 1.5 -> "১.৫×"
function speedLabel(speed: number): string {
  const text = String(Number(speed.toFixed(2)));
  return text.replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]) + "×";
}

// Compact speed control: speaker icon + slider (0.5x to 1.5x) + current value.
// Sets the speed for every pronunciation button on the site.
export function AudioSpeedControl() {
  const speed = useAudioSpeed();
  const label = speedLabel(speed);

  return (
    <div className="flex items-center gap-2" title="উচ্চারণের গতি">
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5 shrink-0 text-accent"
      >
        <path d="M11 5 6 9H2v6h4l5 4z" />
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
      </svg>
      <input
        type="range"
        min={MIN_SPEED}
        max={MAX_SPEED}
        step={SPEED_STEP}
        value={speed}
        onChange={(event) => setAudioSpeed(Number(event.target.value))}
        aria-label="উচ্চারণের গতি"
        aria-valuetext={label}
        className="h-9 w-28 cursor-pointer accent-accent sm:w-36"
      />
      <span className="min-w-12 text-sm font-semibold text-accent tabular-nums">{label}</span>
      {speed !== DEFAULT_SPEED && (
        <button
          type="button"
          onClick={() => setAudioSpeed(DEFAULT_SPEED)}
          aria-label="স্বাভাবিক গতি (১×)"
          className="min-h-8 rounded-full border border-line px-2.5 text-xs text-ink-muted hover:border-accent hover:text-accent"
        >
          ১×
        </button>
      )}
      <PraiseSoundToggle />
    </div>
  );
}