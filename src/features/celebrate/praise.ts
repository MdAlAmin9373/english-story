"use client";

import { useSyncExternalStore } from "react";

// Praise clips in public/audio/praise/<slug>.mp3 (made by scripts/generate-praise.py).
export const PRAISE_SLUGS = [
  "excellent",
  "well-done",
  "great-job",
  "you-got-it",
  "amazing",
  "perfect",
  "brilliant",
  "fantastic",
  "keep-going",
  "super",
] as const;

// Short Bengali messages shown on screen.
export const PRAISE_BN = [
  "দারুণ!",
  "চমৎকার!",
  "একদম ঠিক!",
  "অসাধারণ!",
  "বাহ্, ঠিক হয়েছে!",
  "সাবাস!",
  "খুব ভালো!",
  "নিখুঁত!",
  "দুর্দান্ত!",
  "এগিয়ে চলো!",
] as const;

// The 10 animations (drawn by components/Celebration.tsx, keyframes in app/globals.css).
export const CELEBRATION_KINDS = [
  "confetti",
  "stars",
  "check",
  "sparkle",
  "balloons",
  "fireworks",
  "ripple",
  "trophy",
  "smile",
  "thumbs",
] as const;

export type CelebrationKind = (typeof CELEBRATION_KINDS)[number];

export type CelebrationPick = {
  id: number;
  kind: CelebrationKind;
  message: string;
  slug: string;
};

// Random item, never the same as the previous one, so two correct answers in a row differ.
function pickDifferent<T>(list: readonly T[], previous: T | null): T {
  if (list.length < 2) return list[0];
  let value = list[Math.floor(Math.random() * list.length)];
  while (value === previous) value = list[Math.floor(Math.random() * list.length)];
  return value;
}

let counter = 0;
let lastKind: CelebrationKind | null = null;
let lastMessage: string | null = null;
let lastSlug: string | null = null;

// Call from an event handler (after a correct answer), not during render.
export function pickCelebration(): CelebrationPick {
  lastKind = pickDifferent(CELEBRATION_KINDS, lastKind);
  lastMessage = pickDifferent(PRAISE_BN, lastMessage);
  lastSlug = pickDifferent(PRAISE_SLUGS, lastSlug);
  counter += 1;
  return { id: counter, kind: lastKind, message: lastMessage, slug: lastSlug };
}

// Praise sound on/off, remembered in this browser. On by default.
const KEY = "es-celebrate-sound";
const EVENT = "es-celebrate-sound-change";

export function getPraiseSoundOn(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setPraiseSoundOn(on: boolean) {
  try {
    window.localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Storage blocked: the choice lasts until the page closes.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function usePraiseSoundOn(): boolean {
  return useSyncExternalStore(subscribe, getPraiseSoundOn, () => true);
}