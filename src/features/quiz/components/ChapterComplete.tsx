"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getAudioSpeed } from "@/features/audio/speed";
import { duckWhile, markBigCelebration, playFanfare } from "@/features/celebrate/jingles";
import { getPraiseSoundOn } from "@/features/celebrate/praise";
import { praiseAudio } from "@/features/celebrate/praise-audio";
import { scoreLabel } from "@/features/progress/labels";
import { useQuizProgress } from "./QuizProgress";

// The big celebration starts right away; the small one stays silent (see jingles.ts).
const WAIT_MS = 0;
// How long the big "chapter complete" moment stays before moving on.
const SHOW_MS = 3200;

// When the reader solves the last item during this visit: a big celebration
// (trophy, confetti, fanfare, voice), then the next chapter (or the story page
// after the last one). A chapter that was already complete when the page opened stays put.
export function ChapterComplete({ href, isLast }: { href: string; isLast: boolean }) {
  const router = useRouter();
  const { done, points, maxPoints } = useQuizProgress();
  const doneAtStart = useRef(done);
  // Once per visit: a page restored on Back (or kept alive by the router) must not celebrate again.
  const fired = useRef(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!done || doneAtStart.current || fired.current) return;
    fired.current = true;
    const timers: number[] = [];
    markBigCelebration(WAIT_MS + SHOW_MS);
    timers.push(
      window.setTimeout(() => {
        setShow(true);
        if (!getPraiseSoundOn()) return;
        playFanfare();
        timers.push(
          window.setTimeout(() => {
            const voice = praiseAudio("chapter-complete");
            voice.playbackRate = getAudioSpeed();
            duckWhile(voice);
            voice.play().catch(() => {}); // blocked or missing: stay silent
          }, 700),
        );
      }, WAIT_MS),
    );
    timers.push(window.setTimeout(() => router.push(href), WAIT_MS + SHOW_MS));
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      setShow(false);
    };
  }, [done, href, router]);

  if (!show) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center bg-page/70 backdrop-blur-sm"
    >
      <Confetti />
      <div className="relative flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface px-10 py-8 text-center shadow-lg">
        <span aria-hidden="true" className="text-6xl motion-safe:animate-bounce">
          🏆
        </span>
        <p className="text-3xl font-bold text-accent">{isLast ? "গল্প শেষ!" : "অধ্যায় শেষ!"}</p>
        {maxPoints > 0 && <p className="text-lg text-ink">স্কোর {scoreLabel(points, maxPoints)}</p>}
        <p className="text-sm text-ink-muted">
          {isLast ? "গল্পের পাতায় যাচ্ছি…" : "পরের অধ্যায় খুলছে…"}
        </p>
      </div>
    </div>
  );
}

// Pieces burst out from the centre; skipped when the reader prefers less motion.
function Confetti() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = ref.current;
    if (!box || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const colors = ["var(--accent)", "var(--success)", "var(--focus)", "var(--danger-strong)"];
    const pieces: HTMLSpanElement[] = [];
    for (let i = 0; i < 40; i++) {
      const piece = document.createElement("span");
      piece.className = "absolute left-1/2 top-1/2 h-2.5 w-2.5 rounded-sm";
      piece.style.background = colors[i % colors.length];
      box.appendChild(piece);
      const angle = Math.random() * Math.PI * 2;
      const distance = 180 + Math.random() * 280;
      piece.animate(
        [
          { transform: "translate(-50%, -50%)", opacity: 1 },
          {
            transform: `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px) rotate(${Math.random() * 720}deg)`,
            opacity: 0,
          },
        ],
        { duration: 1400 + Math.random() * 900, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" },
      );
      pieces.push(piece);
    }
    return () => pieces.forEach((p) => p.remove());
  }, []);

  return <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" />;
}