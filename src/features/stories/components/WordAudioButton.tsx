"use client";

import { useEffect, useRef, useState } from "react";
import { getAudioSpeed } from "@/features/audio/speed";

function slugifyWord(word: string): string {
  return word
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

// Keeps the current utterance alive: Chrome/Edge can drop one that is garbage-collected.
let currentUtterance: SpeechSynthesisUtterance | null = null;

// Reads the word with the browser's own voice (en-US). Used when there is no MP3.
function speakWithBrowser(text: string, rate: number): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const synth = window.speechSynthesis;

  // Cancel only if something is actually playing: in Edge, cancel() right before
  // speak() can swallow the new utterance.
  if (synth.speaking || synth.pending) synth.cancel();
  if (synth.paused) synth.resume();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = rate;

  // Prefer a voice installed on the device; Edge's online "Natural" voices can stay silent.
  const voices = synth.getVoices();
  const voice =
    voices.find((v) => v.lang === "en-US" && v.localService) ??
    voices.find((v) => v.lang === "en-US") ??
    voices.find((v) => v.lang.startsWith("en"));
  if (voice) utterance.voice = voice;

  currentUtterance = utterance;
  utterance.onend = () => {
    if (currentUtterance === utterance) currentUtterance = null;
  };
  synth.speak(utterance);
  return true;
}

// Plays /audio/words/<slug>.mp3 if it exists; otherwise falls back to the browser voice,
// so the button is never silent for words that have no recorded file yet.
// Both use the speed chosen in AudioSpeedControl (0.7x, 0.85x or 1x).
export function WordAudioButton({ word }: { word: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const missingRef = useRef(false); // this word has no MP3: skip straight to the voice
  const [failed, setFailed] = useState(false);

  const slug = slugifyWord(word);
  const src = `/audio/words/${slug}.mp3`;

  // Chrome loads its voice list late; ask once so it is ready by the first click.
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    synth.getVoices();
    const onChange = () => synth.getVoices();
    synth.addEventListener("voiceschanged", onChange);
    return () => synth.removeEventListener("voiceschanged", onChange);
  }, []);

  function fallback() {
    if (!speakWithBrowser(word, getAudioSpeed())) setFailed(true);
  }

  function play() {
    setFailed(false);

    if (!slug || missingRef.current) {
      fallback();
      return;
    }

    let audio = audioRef.current;
    if (!audio || !audio.src.endsWith(src)) {
      audio = new Audio(src);
      audio.preload = "auto";
      audioRef.current = audio;
    }

    audio.currentTime = 0;
    audio.playbackRate = getAudioSpeed();
    audio.play().catch((err: unknown) => {
      console.warn("Word audio file not playable, using browser voice:", src, err);
      missingRef.current = true;
      fallback();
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