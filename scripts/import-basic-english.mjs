// Imports one Basic English unit (a JSON file) as a story with chapters.
// Safe to re-run: every row is matched by its order and updated; nothing is deleted,
// so readers' progress and answers stay. Without --apply it is a dry run: all writes
// happen inside a transaction that is then rolled back, so the database checks every
// field but nothing is saved. The "skill" fields in the file are not stored yet.
//
//   node scripts/import-basic-english.mjs content/basic-english/unit-1.json --expect-host=ep-bold-boat
//   node scripts/import-basic-english.mjs content/basic-english/unit-1.json --expect-host=ep-bold-boat --apply
import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const apply = args.includes("--apply");
const expectHost = args.find((a) => a.startsWith("--expect-host="))?.slice("--expect-host=".length);

if (!file || !expectHost) {
  console.error("Usage: node scripts/import-basic-english.mjs <unit.json> --expect-host=<part of host> [--apply]");
  process.exit(1);
}

// A line break or tab pasted inside a JSON string breaks JSON.parse; turn each into a space.
function cleanControlChars(text) { let out = ""; let inString = false; let escaped = false; for (const ch of text) { if (inString) { if (escaped) escaped = false; else if (ch === "\\") escaped = true; else if (ch === "\"") inString = false; else if (ch < " ") { out += " "; continue; } } else if (ch === "\"") inString = true; out += ch; } return out; }
const BENGALI = /[\u0980-\u09FF]/;
const unit = JSON.parse(cleanControlChars(readFileSync(file, "utf8").replace(/^\uFEFF/, "")));

function validate(u) {
  const errors = [];
  const need = (ok, msg) => {
    if (!ok) errors.push(msg);
  };
  const text = (v) => typeof v === "string" && v.trim() !== "";
  const s = u.story ?? {};
  need(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.slug ?? ""), "story.slug must be kebab-case");
  for (const k of ["titleBn", "titleEn", "summaryBn", "summaryEn", "genre", "category"]) {
    need(text(s[k]), `story.${k} is required`);
  }
  need(Number.isInteger(s.level), "story.level must be a whole number");
  need(Array.isArray(u.chapters) && u.chapters.length > 0, "chapters must be a non-empty list");
  const seen = new Set();
  for (const c of u.chapters ?? []) {
    const at = `chapter ${c.order}`;
    need(Number.isInteger(c.order) && c.order > 0 && !seen.has(c.order), `${at}: order missing or repeated`);
    seen.add(c.order);
    for (const k of ["titleBn", "titleEn"]) need(text(c[k]), `${at}: ${k} is required`);
    (c.sentences ?? []).forEach((x, i) => {
      const first = (x.en ?? "").split(/\r?\n/)[0];
      need(text(first) && !BENGALI.test(first), `${at} sentence ${i + 1}: en must start with an English line`);
      need(text(x.bn), `${at} sentence ${i + 1}: bn is required`);
    });
    (c.words ?? []).forEach((w, i) => {
      need(text(w.word) && !BENGALI.test(w.word), `${at} word ${i + 1}: word must be English`);
      need(text(w.meaningBn), `${at} word ${i + 1}: meaningBn is required`);
    });
    (c.questions ?? []).forEach((q, i) => {
      const qa = `${at} question ${i + 1}`;
      const opts = Array.isArray(q.options) ? q.options : [];
      need(["MULTIPLE_CHOICE", "FILL_GAP"].includes(q.type), `${qa}: type must be MULTIPLE_CHOICE or FILL_GAP`);
      need(text(q.promptEn) || text(q.promptBn), `${qa}: a prompt is required`);
      need(opts.length >= 2 && opts.every(text) && new Set(opts).size === opts.length, `${qa}: needs 2+ different options`);
      need(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < opts.length, `${qa}: correctIndex out of range`);
      if (q.type === "FILL_GAP") need((q.promptEn ?? "").includes("___"), `${qa}: FILL_GAP promptEn needs ___`);
      need(!q.hint || q.hint.length <= 400, `${qa}: hint is over 400 characters`);
    });
    (c.orderTasks ?? []).forEach((t, i) => {
      need(text(t.promptBn) && text(t.en) && !BENGALI.test(t.en), `${at} order task ${i + 1}: promptBn and an English en are required`);
      need(!t.hint || t.hint.length <= 400, `${at} order task ${i + 1}: hint is over 400 characters`);
    });
  }
  return errors;
}

const errors = validate(unit);
if (errors.length > 0) {
  console.error(`${file}: ${errors.length} problem(s)`);
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}

class DryRun extends Error {}
const tally = {};
const note = (kind, result) => {
  const k = `${kind} ${result}`;
  tally[k] = (tally[k] ?? 0) + 1;
};

// Finds the row by its natural key (`where`), then updates it or creates it.
async function put(model, kind, where, data) {
  const found = await model.findFirst({ where, select: { id: true } });
  if (found) {
    await model.update({ where: { id: found.id }, data });
    note(kind, "updated");
    return found.id;
  }
  const made = await model.create({ data: { ...where, ...data }, select: { id: true } });
  note(kind, "created");
  return made.id;
}

// Rows the database has beyond what the file lists are kept; this only reports them.
async function extras(model, kind, chapterId, chapterOrder, listed) {
  const n = await model.count({ where: { chapterId, order: { gt: listed } } });
  if (n > 0) console.log(`  note: chapter ${chapterOrder}: ${n} more ${kind} in the database than in the file (kept)`);
}

const db = new PrismaClient();
try {
  await db.$connect();
  const url = process.env.DATABASE_URL ?? "";
  const host = url ? new URL(url).host : "(not set)";
  console.log("host:", host);
  if (!host.includes(expectHost)) {
    console.error(`Stopped: the host does not contain "${expectHost}". Nothing was written.`);
    process.exitCode = 1;
  } else {
    const s = unit.story;
    const status = s.status ?? "DRAFT";
    try {
      await db.$transaction(
        async (tx) => {
          const storyData = {
            titleBn: s.titleBn,
            titleEn: s.titleEn,
            summaryBn: s.summaryBn,
            summaryEn: s.summaryEn,
            genre: s.genre,
            category: s.category,
            level: s.level,
            status,
          };
          const story = await put(tx.story, "story", { slug: s.slug }, storyData);
          for (const c of unit.chapters) {
            const chapterId = await put(tx.chapter, "chapter", { storyId: story, order: c.order }, {
              titleBn: c.titleBn,
              titleEn: c.titleEn,
              requiresLogin: c.requiresLogin ?? true,
              status: c.status ?? status,
            });
            const sentences = c.sentences ?? [];
            for (const [i, x] of sentences.entries()) {
              await put(tx.chapterSentence, "sentence", { chapterId, order: i + 1 }, { en: x.en, bn: x.bn });
            }
            const words = c.words ?? [];
            for (const [i, w] of words.entries()) {
              await put(tx.vocabularyWord, "word", { chapterId, order: i + 1 }, {
                word: w.word,
                meaningBn: w.meaningBn,
                pronunciationBn: w.pronunciationBn,
                exampleEn: w.exampleEn,
                exampleBn: w.exampleBn,
              });
            }
            const notes = c.notes ?? [];
            for (const [i, n] of notes.entries()) {
              await put(tx.chapterNote, "note", { chapterId, order: i + 1 }, {
                kind: n.kind,
                titleBn: n.titleBn,
                titleEn: n.titleEn,
                bodyBn: n.bodyBn,
                exampleEn: n.exampleEn,
              });
            }
            const questions = c.questions ?? [];
            for (const [i, q] of questions.entries()) {
              await put(tx.quizQuestion, "question", { chapterId, order: i + 1 }, {
                type: q.type,
                promptBn: q.promptBn,
                promptEn: q.promptEn,
                options: q.options,
                correctIndex: q.correctIndex,
                hint: q.hint,
              });
            }
            const tasks = c.orderTasks ?? [];
            for (const [i, t] of tasks.entries()) {
              await put(tx.sentenceOrderTask, "order task", { chapterId, order: i + 1 }, {
                promptBn: t.promptBn,
                en: t.en,
                hint: t.hint,
              });
            }
            await extras(tx.chapterSentence, "sentences", chapterId, c.order, sentences.length);
            await extras(tx.vocabularyWord, "words", chapterId, c.order, words.length);
            await extras(tx.chapterNote, "notes", chapterId, c.order, notes.length);
            await extras(tx.quizQuestion, "questions", chapterId, c.order, questions.length);
            await extras(tx.sentenceOrderTask, "order tasks", chapterId, c.order, tasks.length);
          }
          if (!apply) throw new DryRun();
        },
        { maxWait: 20_000, timeout: 180_000 },
      );
      console.log(`Saved story "${s.slug}".`);
    } catch (e) {
      if (!(e instanceof DryRun)) throw e;
      console.log(`Dry run for "${s.slug}": everything checked, nothing saved. Add --apply to save.`);
    }
    for (const [k, n] of Object.entries(tally).sort()) console.log(`  ${k}: ${n}`);
  }
} finally {
  await db.$disconnect();
}