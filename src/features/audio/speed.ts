"use client";

import { useSyncExternalStore } from "react";

// Playback speed shared by every audio button (words and sentences),
// remembered in this browser. Any value from 0.5x to 1.5x in 0.05 steps.
export const MIN_SPEED = 0.5;
export const MAX_SPEED = 1.5;
export const SPEED_STEP = 0.05;
export const DEFAULT_SPEED = 1;

const KEY = "es-audio-speed";
const EVENT = "es-audio-speed-change";

// Rounds to the nearest step and keeps it inside the range; null for junk.
export function normalizeSpeed(value: number): number | null {
  if (!Number.isFinite(value)) return null;
  const stepped = Math.round(value / SPEED_STEP) * SPEED_STEP;
  const clamped = Math.min(MAX_SPEED, Math.max(MIN_SPEED, stepped));
  return Number(clamped.toFixed(2));
}

export function getAudioSpeed(): number {
  if (typeof window === "undefined") return DEFAULT_SPEED;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === null) return DEFAULT_SPEED;
    return normalizeSpeed(Number(raw)) ?? DEFAULT_SPEED;
  } catch {
    return DEFAULT_SPEED;
  }
}

export function setAudioSpeed(value: number) {
  const speed = normalizeSpeed(value) ?? DEFAULT_SPEED;
  try {
    window.localStorage.setItem(KEY, String(speed));
  } catch {
    // Storage blocked (private mode): the choice lasts until the page closes.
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

export function useAudioSpeed(): number {
  return useSyncExternalStore(subscribe, getAudioSpeed, () => DEFAULT_SPEED);
}