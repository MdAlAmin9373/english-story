"use client";

import { useSyncExternalStore } from "react";

// Playback speed shared by every audio button, remembered in this browser.
export const AUDIO_SPEEDS = [0.7, 0.85, 1] as const;
export type AudioSpeed = (typeof AUDIO_SPEEDS)[number];

const KEY = "es-audio-speed";
const EVENT = "es-audio-speed-change";

function isSpeed(value: number): value is AudioSpeed {
  return (AUDIO_SPEEDS as readonly number[]).includes(value);
}

export function getAudioSpeed(): AudioSpeed {
  if (typeof window === "undefined") return 1;
  try {
    const value = Number(window.localStorage.getItem(KEY));
    return isSpeed(value) ? value : 1;
  } catch {
    return 1;
  }
}

export function setAudioSpeed(speed: AudioSpeed) {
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

export function useAudioSpeed(): AudioSpeed {
  return useSyncExternalStore(subscribe, getAudioSpeed, () => 1);
}