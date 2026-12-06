# Makes the 10 praise clips played after a correct answer:
#   public/audio/praise/<slug>.mp3   (same voice as the word and sentence audio)
# Run once from the project folder: python scripts/generate-praise.py
import asyncio
import os

import edge_tts

VOICE = "en-US-AriaNeural"
OUTPUT_DIR = os.path.join("public", "audio", "praise")

# slug -> spoken text. The slugs are also listed in src/features/celebrate/praise.ts.
PRAISE = {
    "excellent": "Excellent!",
    "well-done": "Well done!",
    "great-job": "Great job!",
    "you-got-it": "You got it!",
    "amazing": "Amazing!",
    "perfect": "Perfect!",
    "brilliant": "Brilliant!",
    "fantastic": "Fantastic!",
    "keep-going": "Keep going!",
    "super": "Super!",
}


async def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    made = skipped = failed = 0
    for slug, text in PRAISE.items():
        path = os.path.join(OUTPUT_DIR, f"{slug}.mp3")
        if os.path.exists(path) and os.path.getsize(path) > 1000:
            skipped += 1
            continue
        try:
            # A little brighter and quicker than normal, to sound cheerful.
            await edge_tts.Communicate(text, VOICE, rate="+5%", pitch="+10Hz", volume="+80%").save(path)
            made += 1
            print(f"Saved: {slug}.mp3")
        except Exception as e:
            failed += 1
            print(f"Error ({text}): {e}")
        await asyncio.sleep(0.3)
    print(f"Praise: new {made}, already had {skipped}, failed {failed}")


if __name__ == "__main__":
    asyncio.run(main())