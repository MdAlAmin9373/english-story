import { AudioButton } from "@/features/audio/components/AudioButton";

// Same rule as scripts/extract-words.mjs and scripts/generate-mp3.py.
function slugifyWord(word: string): string {
  return word
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

// Word pronunciation: /audio/words/<slug>.mp3, or the browser voice if there is no file.
export function WordAudioButton({ word }: { word: string }) {
  const slug = slugifyWord(word);
  return (
    <AudioButton
      text={word}
      src={slug ? `/audio/words/${slug}.mp3` : null}
      label={`Play pronunciation for ${word}`}
    />
  );
}