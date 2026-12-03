"use client";

import { AUDIO_SPEEDS, setAudioSpeed, useAudioSpeed, type AudioSpeed } from "../speed";

const LABEL: Record<AudioSpeed, string> = { 0.7: "০.৭×", 0.85: "০.৮৫×", 1: "১×" };

// Three buttons (0.7x, 0.85x, 1x) that set the speed for all pronunciation audio.
export function AudioSpeedControl() {
  const speed = useAudioSpeed();

  return (
    <div role="group" aria-label="উচ্চারণের গতি" className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-ink-muted">উচ্চারণের গতি:</span>
      {AUDIO_SPEEDS.map((value) => {
        const active = value === speed;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            onClick={() => setAudioSpeed(value)}
            className={`min-h-9 rounded-lg border px-3 text-sm ${
              active ? "border-accent text-accent" : "border-line text-ink hover:border-accent"
            }`}
          >
            {LABEL[value]}
          </button>
        );
      })}
    </div>
  );
}