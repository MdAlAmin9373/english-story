// Lists every vocabulary word and chapter sentence in the database (the one in your
// .env or $env:DATABASE_URL) and whether its MP3 exists. Writes words.json and sentences.json.
// Run: node scripts/extract-words.mjs   then: python scripts/generate-mp3.py
import { PrismaClient } from "@prisma/client";
import { existsSync, writeFileSync } from "node:fs";

// Same rule as WordAudioButton.tsx.
function slugifyWord(word) {
  return word
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

// Same rules as src/features/audio/audio-key.ts (other scripts dropped, English kept).
const NOT_ENGLISH = /[^A-Za-z0-9\s.,!?'"\-:;()%&$/+\u2019\u2018\u201C\u201D]/g;
const KEEP_WORD = /[A-Za-z0-9+/&%$]/;
const FNV_OFFSET = BigInt("0xcbf29ce484222325");
const FNV_PRIME = BigInt("0x100000001b3");
const MASK_64 = BigInt("0xffffffffffffffff");

function spokenEnglish(text) {
  return text
    .replace(NOT_ENGLISH, " ")
    .split(/\s+/)
    .filter((word) => KEEP_WORD.test(word))
    .join(" ");
}

function sentenceAudioKey(spoken) {
  let hash = FNV_OFFSET;
  for (const byte of new TextEncoder().encode(spoken)) {
    hash ^= BigInt(byte);
    hash = (hash * FNV_PRIME) & MASK_64;
  }
  return hash.toString(16).padStart(16, "0");
}

const db = new PrismaClient();

async function main() {
  // Words
  const wordRows = await db.vocabularyWord.findMany({ select: { word: true } });
  const uniqueWords = [...new Set(wordRows.map((r) => r.word.trim()))].filter(Boolean).sort();
  const words = uniqueWords.map((word) => {
    const slug = slugifyWord(word);
    return { word, slug, hasAudio: existsSync(`public/audio/words/${slug}.mp3`) };
  });
  writeFileSync("words.json", JSON.stringify(words, null, 2));

  // Sentences: English field first; if it has no English (fields swapped), the Bengali field.
  const sentenceRows = await db.chapterSentence.findMany({ select: { en: true, bn: true } });
  let noEnglish = 0;
  const spokenSet = new Set();
  for (const row of sentenceRows) {
    const fromEn = spokenEnglish(row.en);
    const spoken = /[A-Za-z]/.test(fromEn) ? fromEn : spokenEnglish(row.bn);
    if (/[A-Za-z]/.test(spoken)) spokenSet.add(spoken);
    else noEnglish += 1;
  }
  const sentences = [...spokenSet].map((en) => {
    const key = sentenceAudioKey(en);
    return { en, key, hasAudio: existsSync(`public/audio/sentences/${key}.mp3`) };
  });
  writeFileSync("sentences.json", JSON.stringify(sentences, null, 2));

  const missingWords = words.filter((w) => !w.hasAudio);
  const missingSentences = sentences.filter((s) => !s.hasAudio);
  console.log(`Words: ${words.length}, missing audio: ${missingWords.length}`);
  for (const w of missingWords) console.log(`  word: ${w.word} -> ${w.slug}.mp3`);
  console.log(
    `Sentences: ${sentences.length}, missing audio: ${missingSentences.length}, skipped (no English): ${noEnglish}`,
  );
  for (const s of missingSentences) console.log(`  sentence: ${s.key}.mp3  "${s.en}"`);
}

main().finally(() => db.$disconnect());