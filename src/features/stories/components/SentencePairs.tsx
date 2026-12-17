import { AudioButton } from "@/features/audio/components/AudioButton";
import { AudioSpeedControl } from "@/features/audio/components/AudioSpeedControl";
import { sentenceAudio } from "@/features/audio/audio-key";

// Sentence pairs as shown to readers (also used by the admin preview).
// English comes first and large, with the speaker button. The first line of the
// English field is the sentence; any further lines (the pronunciation in Bengali
// letters) are shown smaller beneath it. The Bengali meaning comes second, muted.
// The speaker reads only the English part (other scripts are skipped); it plays
// /audio/sentences/<key>.mp3 or falls back to the browser voice.
export function SentencePairs({
  sentences,
}: {
  sentences: { order: number; bn: string; en: string }[];
}) {
  return (
    <>
      {sentences.length > 0 && (
        <div className="flex justify-end">
          <AudioSpeedControl />
        </div>
      )}
      <ol className="flex flex-col gap-3">
        {sentences.map((sentence) => {
          const audio = sentenceAudio(sentence.en) ?? sentenceAudio(sentence.bn);
          const swapped = !/[A-Za-z]/.test(sentence.en.split(/\r?\n/)[0]) && /[A-Za-z]/.test(sentence.bn.split(/\r?\n/)[0]);
          const enText = swapped ? sentence.bn : sentence.en;
          const bnText = swapped ? sentence.en : sentence.bn;
          const lines = enText.split(/\r?\n/);
          const english = lines.filter((l) => !/[\u0980-\u09FF]/.test(l)).join("\n").trim();
          const pronunciation = lines.filter((l) => /[\u0980-\u09FF]/.test(l)).join("\n").trim();
          return (
            <li
              key={sentence.order}
              className="grid gap-2 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 sm:gap-4"
            >
              <div className="flex items-start gap-2">
                <div>
                  <p lang="en" className="whitespace-pre-line text-lg text-ink">
                    {english}
                  </p>
                  {pronunciation && (
                    <p className="mt-1 whitespace-pre-line text-sm text-ink-muted">
                      {pronunciation}
                    </p>
                  )}
                </div>
                {audio && (
                  <span className="mt-0.5 sm:mt-1">
                    <AudioButton
                      text={audio.spoken}
                      src={audio.src}
                      label={`Play sentence: ${audio.spoken}`}
                    />
                  </span>
                )}
              </div>
              <p className="text-ink-muted sm:text-lg">{bnText}</p>
            </li>
          );
        })}
      </ol>
    </>
  );
}