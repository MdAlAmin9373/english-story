// Sentence audio file names: /audio/sentences/<key>.mp3
// Only the English part of the text is spoken: letters of any other script (Bengali etc.)
// are removed first. key = FNV-1a 64-bit hash of that English text, 16 hex chars.
// The same rules are in scripts/extract-words.mjs and scripts/generate-mp3.py:
// change all three together.

const FNV_OFFSET = BigInt("0xcbf29ce484222325");
const FNV_PRIME = BigInt("0x100000001b3");
const MASK_64 = BigInt("0xffffffffffffffff");

// Everything except English letters, digits, whitespace and common punctuation.
const NOT_ENGLISH = /[^A-Za-z0-9\s.,!?'"\-:;()%&$/+’‘“”]/g;
// A word is kept only if it has a letter, digit or one of + / & % $ (drops lone ":" etc.).
const KEEP_WORD = /[A-Za-z0-9+/&%$]/;

// "One morning... • অনুবাদ: এক সকালে..." -> "One morning..." ; Bengali only -> ""
export function spokenEnglish(text: string): string {
  return text
    .replace(NOT_ENGLISH, " ")
    .split(/\s+/)
    .filter((word) => KEEP_WORD.test(word))
    .join(" ");
}

export function sentenceAudioKey(spoken: string): string {
  const bytes = new TextEncoder().encode(spoken);
  let hash = FNV_OFFSET;
  for (const byte of bytes) {
    hash ^= BigInt(byte);
    hash = (hash * FNV_PRIME) & MASK_64;
  }
  return hash.toString(16).padStart(16, "0");
}

// null when the text has no English to read.
export function sentenceAudio(text: string): { spoken: string; src: string } | null {
  const spoken = spokenEnglish(text);
  if (!/[A-Za-z]/.test(spoken)) return null;
  return { spoken, src: `/audio/sentences/${sentenceAudioKey(spoken)}.mp3` };
}