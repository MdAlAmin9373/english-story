"use client";

import { useEffect, useState } from "react";
import { getAudioSpeed } from "@/features/audio/speed";
import { praiseAudio } from "../praise-audio";
import { bigCelebrationActive, duckWhile, playJingle } from "../jingles";
import { getPraiseSoundOn, type CelebrationKind, type CelebrationPick } from "../praise";

const COLORS = ["var(--accent)", "var(--success)", "var(--focus)", "var(--danger-strong)"];
const SPARKLE_SPOTS = [
  [10, 20], [82, 15], [28, 72], [70, 66], [50, 28], [14, 50], [86, 46], [46, 82],
];
const BALLOON_LEFT = [8, 24, 40, 56, 72, 88];

// Points around a circle, for the bursts (deterministic, so render stays pure).
function ring(count: number, rx: number, ry: number) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    return { dx: `${Math.round(Math.cos(angle) * rx)}px`, dy: `${Math.round(Math.sin(angle) * ry)}px` };
  });
}

function Effects({ kind }: { kind: CelebrationKind }) {
  switch (kind) {
    case "confetti":
      return Array.from({ length: 16 }, (_, i) => (
        <span
          key={i}
          className="celebrate-confetti"
          style={{ left: `${(i * 37) % 100}%`, background: COLORS[i % COLORS.length], animationDelay: `${(i % 8) * 0.05}s` }}
        />
      ));
    case "stars":
      return ring(8, 120, 80).map((p, i) => (
        <span key={i} className="celebrate-burst text-2xl" style={{ "--dx": p.dx, "--dy": p.dy } as React.CSSProperties}>
          ⭐
        </span>
      ));
    case "fireworks":
      return ring(14, 100, 70).map((p, i) => (
        <span
          key={i}
          className="celebrate-burst celebrate-dot"
          style={{ "--dx": p.dx, "--dy": p.dy, background: COLORS[i % COLORS.length] } as React.CSSProperties}
        />
      ));
    case "sparkle":
      return SPARKLE_SPOTS.map(([x, y], i) => (
        <span key={i} className="celebrate-twinkle" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.07}s` }}>
          ✨
        </span>
      ));
    case "balloons":
      return BALLOON_LEFT.map((x, i) => (
        <span key={i} className="celebrate-rise" style={{ left: `${x}%`, animationDelay: `${i * 0.08}s` }}>
          🎈
        </span>
      ));
    case "ripple":
      return [0, 0.2, 0.4].map((delay) => (
        <span key={delay} className="celebrate-ring" style={{ animationDelay: `${delay}s` }} />
      ));
    case "check":
      return <span className="celebrate-center celebrate-pop text-success">✓</span>;
    case "trophy":
      return <span className="celebrate-center celebrate-spin">🏆</span>;
    case "smile":
      return <span className="celebrate-center celebrate-bounce">😄</span>;
    case "thumbs":
      return <span className="celebrate-center celebrate-bounce">👍</span>;
  }
}

// One celebration: animation + Bengali message + (if sound is on) a praise clip.
function Burst({ pick }: { pick: CelebrationPick }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (getPraiseSoundOn()) {
      const audio = praiseAudio(pick.slug);
      audio.playbackRate = getAudioSpeed();
      if (!bigCelebrationActive()) { playJingle(); duckWhile(audio); audio.play().catch(() => {}); } // blocked or missing: stay silent
    }
    const timer = setTimeout(() => setVisible(false), 1700);
    return () => clearTimeout(timer);
  }, [pick]);

  if (!visible) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-xl">
      <div className="celebrate-fx absolute inset-0">
        <Effects kind={pick.kind} />
      </div>
      <div className="absolute inset-x-0 top-3 flex justify-center">
        <span className="celebrate-msg rounded-full border border-success bg-surface px-4 py-1 text-base font-bold text-success shadow-sm">
          {pick.message}
        </span>
      </div>
    </div>
  );
}

// Place inside a card that has `relative`. Pass a new pick (from pickCelebration) after
// each correct answer; null shows nothing.
export function Celebration({ pick }: { pick: CelebrationPick | null }) {
  if (!pick) return null;
  return <Burst key={pick.id} pick={pick} />;
}