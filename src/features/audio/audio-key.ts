// File name for a sentence's audio: /audio/sentences/<key>.mp3
// key = FNV-1a 64-bit hash of the English text (whitespace collapsed), 16 hex chars.
// The same rule is in scripts/generate-mp3.py: change both together.
// Editing a sentence changes its key, so stale audio is never played.

const FNV_OFFSET = BigInt("0xcbf29ce484222325");
const FNV_PRIME = BigInt("0x100000001b3");
const MASK_64 = BigInt("0xffffffffffffffff");

export function normalizeSentence(en: string): string {
  return en.trim().replace(/\s+/g, " ");
}

export function sentenceAudioKey(en: string): string {
  const bytes = new TextEncoder().encode(normalizeSentence(en));
  let hash = FNV_OFFSET;
  for (const byte of bytes) {
    hash ^= BigInt(byte);
    hash = (hash * FNV_PRIME) & MASK_64;
  }
  return hash.toString(16).padStart(16, "0");
}

export function sentenceAudioSrc(en: string): string {
  return `/audio/sentences/${sentenceAudioKey(en)}.mp3`;
}