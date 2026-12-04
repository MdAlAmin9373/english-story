# Makes public/audio/words/<slug>.mp3 for every word in words.json that has no audio yet.
# words.json comes from: node scripts/extract-words.mjs
# Run from the project folder: python scripts/generate-mp3.py
import asyncio
import json
import os
import re

import edge_tts

VOICE = "en-US-AriaNeural"  # same voice as the existing files
OUTPUT_DIR = os.path.join("public", "audio", "words")


def slugify_word(word: str) -> str:
    """Same rule as WordAudioButton.tsx, so file names always match."""
    s = word.strip().lower()
    s = re.sub(r"[\s_]+", "-", s)
    s = re.sub(r"[^a-z0-9-]", "", s)
    s = re.sub(r"-+", "-", s)
    return s.strip("-")


def load_words():
    with open("words.json", "r", encoding="utf-8") as f:
        data = json.load(f)
    items = []
    for entry in data:
        if isinstance(entry, str):  # old format: ["village", ...]
            word = entry.strip()
            items.append((word, slugify_word(word)))
        else:  # new format: [{"word": ..., "slug": ...}, ...]
            word = str(entry["word"]).strip()
            items.append((word, entry.get("slug") or slugify_word(word)))
    return [(w, s) for w, s in items if w and s]


async def main():
    words = load_words()
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    print(f"Words: {len(words)}")

    made = skipped = failed = 0
    for i, (word, slug) in enumerate(words, 1):
        path = os.path.join(OUTPUT_DIR, f"{slug}.mp3")
        if os.path.exists(path) and os.path.getsize(path) > 1000:
            skipped += 1
            continue
        try:
            await edge_tts.Communicate(word, VOICE).save(path)
            made += 1
            print(f"[{i}/{len(words)}] Saved: {slug}.mp3")
        except Exception as e:  # keep going with the other words
            failed += 1
            print(f"[{i}/{len(words)}] Error ({word}): {e}")
        await asyncio.sleep(0.3)  # small pause between requests

    print(f"Done. New: {made}, already had audio: {skipped}, failed: {failed}")


if __name__ == "__main__":
    asyncio.run(main())