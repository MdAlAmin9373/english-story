// Lists every vocabulary word in the database (the one in your .env) and whether
// public/audio/words/<slug>.mp3 exists for it. Writes words.json.
// Run: node scripts/extract-words.mjs
import { PrismaClient } from "@prisma/client";
import { existsSync, writeFileSync } from "node:fs";

// Same rule as WordAudioButton, so the file names always match.
function slugifyWord(word) {
  return word
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const db = new PrismaClient();

async function main() {
  const rows = await db.vocabularyWord.findMany({ select: { word: true } });
  const unique = [...new Set(rows.map((r) => r.word.trim()))].sort();

  const words = unique.map((word) => {
    const slug = slugifyWord(word);
    return { word, slug, hasAudio: existsSync(`public/audio/words/${slug}.mp3`) };
  });

  writeFileSync("words.json", JSON.stringify(words, null, 2));

  const missing = words.filter((w) => !w.hasAudio);
  console.log(`Words: ${words.length}, with audio: ${words.length - missing.length}, missing: ${missing.length}`);
  for (const w of missing) console.log(`  missing: ${w.word} -> ${w.slug}.mp3`);
}

main().finally(() => db.$disconnect());