// Short "correct answer" jingles, synthesised with Web Audio.
// Nothing to download, so they start the instant the answer is checked.
// They play together with the praise MP3, and the music ducks (gets
// quieter) while the voice is speaking so the English stays clear.
//
// The numbers in the comments match the preview list the jingles were
// picked from: 1, 2, 4, 6, 11, 14, 17, 20, 33, 57, 58.

type Engine = { c: AudioContext; out: GainNode };

const MUSIC_VOLUME = 2.5;
const DUCK_LEVEL = 0.7; // share of MUSIC_VOLUME while the voice plays
const DUCK_SAFETY_MS = 2500;

let engine: Engine | null = null;
let lastJingle = -1;
let duckToken = 0;

function getEngine(): Engine | null {
  if (typeof window === "undefined") return null;
  const AC =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AC) return null;
  if (!engine) {
    const c = new AC();
    const out = c.createGain();
    out.gain.value = MUSIC_VOLUME;
    const limiter = c.createDynamicsCompressor(); limiter.threshold.value = -6; limiter.knee.value = 6; limiter.ratio.value = 12; limiter.attack.value = 0.003; limiter.release.value = 0.15; out.connect(limiter); limiter.connect(c.destination);
    engine = { c, out };
  }
  if (engine.c.state === "suspended") void engine.c.resume();
  return engine;
}

function tone(
  e: Engine,
  freq: number,
  start: number,
  dur: number,
  type: OscillatorType,
  vol: number,
  attack = 0.01,
): void {
  const now = e.c.currentTime + start;
  const osc = e.c.createOscillator();
  const env = e.c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  env.gain.setValueAtTime(0.0001, now);
  env.gain.exponentialRampToValueAtTime(vol, now + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(env);
  env.connect(e.out);
  osc.start(now);
  osc.stop(now + dur + 0.05);
}

/** A tone with a gentle volume wobble (vibraphone). */
function tremolo(e: Engine, freq: number, start: number, dur: number, vol: number): void {
  const now = e.c.currentTime + start;
  const osc = e.c.createOscillator();
  const wobble = e.c.createGain();
  const env = e.c.createGain();
  const lfo = e.c.createOscillator();
  const depth = e.c.createGain();
  osc.frequency.value = freq;
  lfo.frequency.value = 5.5;
  depth.gain.value = 0.4;
  wobble.gain.value = 0.6;
  lfo.connect(depth);
  depth.connect(wobble.gain);
  env.gain.setValueAtTime(0.0001, now);
  env.gain.exponentialRampToValueAtTime(vol, now + 0.01);
  env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(wobble);
  wobble.connect(env);
  env.connect(e.out);
  osc.start(now);
  lfo.start(now);
  osc.stop(now + dur + 0.05);
  lfo.stop(now + dur + 0.05);
}

/** Filtered noise that sweeps upward (the "whoosh"). */
function whoosh(e: Engine, start: number, dur: number, vol: number, from: number, to: number): void {
  const now = e.c.currentTime + start;
  const length = Math.floor(e.c.sampleRate * dur);
  const buffer = e.c.createBuffer(1, length, e.c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const src = e.c.createBufferSource();
  src.buffer = buffer;
  const filter = e.c.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.5;
  filter.frequency.setValueAtTime(from, now);
  filter.frequency.exponentialRampToValueAtTime(to, now + dur);
  const env = e.c.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(vol, now + dur * 0.6);
  env.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(filter);
  filter.connect(env);
  env.connect(e.out);
  src.start(now);
}

const JINGLES: ReadonlyArray<(e: Engine) => void> = [
  // 1. Bell chime
  (e) => {
    tone(e, 1046.5, 0, 1.2, "sine", 0.25);
    tone(e, 2093, 0, 0.6, "sine", 0.07);
    tone(e, 1318.5, 0.18, 1.4, "sine", 0.25);
    tone(e, 2637, 0.18, 0.6, "sine", 0.05);
  },
  // 2. Do-mi-so-do
  (e) => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(e, f, i * 0.09, 0.4, "triangle", 0.25));
  },
  // 4. Level up
  (e) => {
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) =>
      tone(e, f, i * 0.06, 0.12, "square", 0.08),
    );
    tone(e, 2093, 0.36, 0.4, "square", 0.08);
  },
  // 6. Marimba
  (e) => {
    [783.99, 1046.5, 1318.5].forEach((f, i) => {
      tone(e, f, i * 0.12, 0.35, "sine", 0.3);
      tone(e, f * 4, i * 0.12, 0.06, "sine", 0.04);
    });
  },
  // 11. Xylophone
  (e) => {
    [1046.5, 1174.7, 1318.5, 1568, 1760].forEach((f, i) => {
      tone(e, f, i * 0.07, 0.3, "sine", 0.25);
      tone(e, f * 3, i * 0.07, 0.05, "sine", 0.05);
    });
  },
  // 14. Piano chord
  (e) => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone(e, f, i * 0.03, 1.3, "triangle", 0.14);
      tone(e, f * 2, i * 0.03, 0.5, "sine", 0.04);
    });
  },
  // 17. Kalimba
  (e) => {
    [783.99, 987.77, 1174.7, 1568].forEach((f, i) => {
      tone(e, f, i * 0.11, 0.5, "sine", 0.22, 0.003);
      tone(e, f * 5.4, i * 0.11, 0.04, "sine", 0.04);
    });
  },
  // 20. Success wave
  (e) => {
    [523.25, 659.25, 783.99, 987.77, 1318.5].forEach((f, i) =>
      tone(e, f, i * 0.08, 1.2, "sine", 0.12, 0.08),
    );
  },
  // 33. Vibraphone
  (e) => {
    [698.46, 880, 1046.5, 1318.5].forEach((f, i) => tremolo(e, f, i * 0.08, 1.1, 0.12));
  },
  // 57. Whoosh + ding
  (e) => {
    whoosh(e, 0, 0.35, 0.3, 400, 3500);
    tone(e, 1568, 0.32, 0.9, "sine", 0.25, 0.002);
    tone(e, 3136, 0.32, 0.4, "sine", 0.06);
  },
  // 58. Quiz-show ding-ding
  (e) => {
    tone(e, 1046.5, 0, 0.35, "sine", 0.28, 0.002);
    tone(e, 2093, 0, 0.2, "sine", 0.06);
    tone(e, 1318.5, 0.18, 0.8, "sine", 0.28, 0.002);
    tone(e, 2637, 0.18, 0.2, "sine", 0.06);
  },
];

/** Play one random jingle, never the same one twice in a row. */
export function playJingle(): void {
  const e = getEngine();
  if (!e) return;
  let i = Math.floor(Math.random() * JINGLES.length);
  if (JINGLES.length > 1 && i === lastJingle) i = (i + 1) % JINGLES.length;
  lastJingle = i;
  try {
    JINGLES[i](e);
  } catch {
    // audio is a bonus: never let it break the celebration
  }
}

/** Lower the music while `voice` plays, then bring it back. */
export function duckWhile(voice: HTMLAudioElement): void {
  const e = getEngine();
  if (!e) return;
  const token = ++duckToken;
  const gain = e.out.gain;
  const now = e.c.currentTime;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(MUSIC_VOLUME, now);
  gain.linearRampToValueAtTime(MUSIC_VOLUME * DUCK_LEVEL, now + 0.15);
  const restore = () => {
    if (token !== duckToken) return; // a newer celebration owns the volume
    const t = e.c.currentTime;
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(MUSIC_VOLUME, t, 0.15);
  };
  voice.addEventListener("ended", restore, { once: true });
  voice.addEventListener("error", restore, { once: true });
  window.setTimeout(restore, DUCK_SAFETY_MS);
}

// Browsers (iPhone Safari above all) only let audio start after a tap.
// The celebration starts after the server answers, so wake the audio
// engine on the first tap or key press instead.
if (typeof window !== "undefined") {
  const unlock = () => {
    getEngine();
  };
  window.addEventListener("pointerdown", unlock, { once: true, capture: true });
  window.addEventListener("keydown", unlock, { once: true, capture: true });
}
/** A bigger jingle for finishing a whole chapter: a short fanfare, then a sparkle. */
export function playFanfare(): void {
  const e = getEngine();
  if (!e) return;
  try {
    const notes: Array<[number, number, number]> = [
      [392, 0, 0.14],
      [523.25, 0.15, 0.14],
      [659.25, 0.3, 0.14],
      [783.99, 0.45, 0.8],
    ];
    for (const [f, t, d] of notes) {
      tone(e, f, t, d, 'triangle', 0.22);
      tone(e, f * 2, t, d * 0.6, 'sine', 0.06);
    }
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(e, f, 0.95 + i * 0.06, 0.7, 'sine', 0.12, 0.002));
  } catch {
    // audio is a bonus: never let it break the celebration
  }
}

let bigCelebrationUntil = 0;

/** The chapter-complete celebration is on: the small per-question one stays silent. */
export function markBigCelebration(ms: number): void {
  bigCelebrationUntil = Date.now() + ms;
}

export function bigCelebrationActive(): boolean {
  return Date.now() < bigCelebrationUntil;
}
