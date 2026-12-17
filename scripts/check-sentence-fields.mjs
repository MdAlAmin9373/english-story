// Read-only. For every ChapterSentence, reports which script each line of the
// bn and en fields is written in (EN = English letters, BN = Bengali letters),
// grouped per story. Prints only the database host and counts, never the text.
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

function kind(line) {
  const bn = (line.match(/[\u0980-\u09FF]/g) || []).length;
  const en = (line.match(/[A-Za-z]/g) || []).length;
  if (bn === 0 && en === 0) return "-";
  return bn > en ? "BN" : "EN";
}

function shape(text) {
  return text.split(/\r?\n/).filter((l) => l.trim() !== "").map(kind).join("+") || "empty";
}

try {
  const rows = await db.chapterSentence.findMany({
    select: { bn: true, en: true, chapter: { select: { story: { select: { slug: true } } } } },
  });
  const url = process.env.DATABASE_URL;
  console.log("host:", url ? new URL(url).host : "(not set)");
  const byStory = new Map();
  for (const r of rows) {
    const slug = r.chapter.story.slug;
    const key = `bn=${shape(r.bn)}  en=${shape(r.en)}`;
    const counts = byStory.get(slug) ?? {};
    counts[key] = (counts[key] ?? 0) + 1;
    byStory.set(slug, counts);
  }
  for (const [slug, counts] of [...byStory].sort()) {
    console.log(`\n${slug}`);
    for (const [k, n] of Object.entries(counts).sort((a, b) => b[1] - a[1])) {
      console.log(`  ${String(n).padStart(4)}  ${k}`);
    }
  }
} finally {
  await db.$disconnect();
}