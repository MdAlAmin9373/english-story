import { AudioButton } from "@/features/audio/components/AudioButton";
import { AudioSpeedControl } from "@/features/audio/components/AudioSpeedControl";
import { sentenceAudioSrc } from "@/features/audio/audio-key";

// Bengali / English sentence pairs as shown to readers (also used by the admin preview).
// Each English sentence has a speaker button: /audio/sentences/<key>.mp3 or the browser voice.
// The speed control here is the same shared setting as the one next to "Important words".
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
        {sentences.map((sentence) => (
          <li
            key={sentence.order}
            className="grid gap-2 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 sm:gap-4"
          >
            <p className="text-lg text-ink">{sentence.bn}</p>
            <div className="flex items-start gap-2">
              <p lang="en" className="text-ink-muted sm:text-lg">
                {sentence.en}
              </p>
              <span className="mt-0.5 sm:mt-1">
                <AudioButton
                  text={sentence.en}
                  src={sentenceAudioSrc(sentence.en)}
                  label={`Play sentence: ${sentence.en}`}
                />
              </span>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}