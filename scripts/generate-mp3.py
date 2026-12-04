# Makes MP3s for every word (words.json) and sentence (sentences.json) that has none yet.
#   words     -> public/audio/words/<slug>.mp3
#   sentences -> public/audio/sentences/<key>.mp3  (English part only)
# Both lists come from: node scripts/extract-words.mjs
# Run from the project folder: python scripts/generate-mp3.py
import asyncio
import json
import os
import re

import edge_tts

VOICE = "en-US-AriaNeural"  # same voice as the existing files
WORDS_DIR = os.path.join("public", "audio", "words")
SENTENCES_DIR = os.path.join("public", "audio", "sentences")

# Same rules as src/features/audio/audio-key.ts.
NOT_ENGLISH = re.compile(r"[^A-Za-z0-9\s.,!?'\"\-:;()%&$/+’‘“”]")
KEEP_WORD = re.compile(r"[A-Za-z0-9+/&%$]")


def slugify_word(word: str) -> str:
    """Same rule as WordAudioButton.tsx."""
    s = word.strip().lower()
    s = re.sub(r"[\s_]+", "-", s)
    s = re.sub(r"[^a-z0-9-]", "", s)
    s = re.sub(r"-+", "-", s)
    return s.strip("-")


def spoken_english(text: str) -> str:
    """Drops letters of other scripts (Bengali etc.) and lone punctuation."""
    return " ".join(w for w in NOT_ENGLISH.sub(" ", text).split() if KEEP_WORD.search(w))


def sentence_key(spoken: str) -> str:
    """FNV-1a 64-bit, same as audio-key.ts."""
    h = 0xCBF29CE484222325
    for b in spoken.encode("utf-8"):
        h ^= b
        h = (h * 0x100000001B3) & 0xFFFFFFFFFFFFFFFF
    return f"{h:016x}"


def load_json(path):
    if not os.path.exists(path):
        return []
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def load_words():
    items = []
    for entry in load_json("words.json"):
        if isinstance(entry, str):  # old format: ["village", ...]
            word = entry.strip()
            items.append((word, slugify_word(word)))
        else:
            word = str(entry["word"]).strip()
            items.append((word, entry.get("slug") or slugify_word(word)))
    return [(text, name) for text, name in items if text and name]


def load_sentences():
    items = []
    for entry in load_json("sentences.json"):
        spoken = spoken_english(str(entry["en"]))
        if not re.search(r"[A-Za-z]", spoken):
            print(f"Skipped (no English): {str(entry['en'])[:60]}")
            continue
        key = sentence_key(spoken)
        if entry.get("key") and entry["key"] != key:
            print(f"Warning: key mismatch for \"{spoken}\" ({entry['key']} vs {key}); using {key}")
        items.append((spoken, key))
    return items


async def make_all(label, items, folder):
    os.makedirs(folder, exist_ok=True)
    made = skipped = failed = 0
    for i, (text, name) in enumerate(items, 1):
        path = os.path.join(folder, f"{name}.mp3")
        if os.path.exists(path) and os.path.getsize(path) > 1000:
            skipped += 1
            continue
        try:
            await edge_tts.Communicate(text, VOICE).save(path)
            made += 1
            print(f"[{label} {i}/{len(items)}] Saved: {name}.mp3")
        except Exception as e:  # keep going with the rest
            failed += 1
            print(f"[{label} {i}/{len(items)}] Error ({text}): {e}")
        await asyncio.sleep(0.3)  # small pause between requests
    print(f"{label}: new {made}, already had audio {skipped}, failed {failed}")


async def main():
    await make_all("words", load_words(), WORDS_DIR)
    await make_all("sentences", load_sentences(), SENTENCES_DIR)
    print("Done.")


if __name__ == "__main__":
    asyncio.run(main())