import { getPraiseSoundOn, PRAISE_SLUGS } from "./praise";

const cache = new Map<string, HTMLAudioElement>();
let preloaded = false;

function load(slug: string): HTMLAudioElement {
  let audio = cache.get(slug);
  if (!audio) {
    audio = new Audio("/audio/praise/" + slug + ".mp3");
    audio.preload = "auto";
    cache.set(slug, audio);
  }
  return audio;
}

/** Download all praise clips ahead of time so they play instantly. */
export function preloadPraise(): void {
  if (preloaded || typeof window === "undefined" || !getPraiseSoundOn()) return;
  preloaded = true;
  for (const slug of PRAISE_SLUGS) load(slug).load();
}

/** A ready-to-play clip, rewound to the start. */
export function praiseAudio(slug: string): HTMLAudioElement {
  const audio = load(slug);
  audio.currentTime = 0;
  return audio;
}

if (typeof window !== "undefined") window.setTimeout(preloadPraise, 1500);
