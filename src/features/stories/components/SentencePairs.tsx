import { AudioButton } from "@/features/audio/components/AudioButton";
import { AudioSpeedControl } from "@/features/audio/components/AudioSpeedControl";
import { sentenceAudio } from "@/features/audio/audio-key";

// Bengali / English sentence pairs as shown to readers (also used by the admin preview).
// The speaker button reads only the English part of the English field (other scripts are
// skipped); it plays /audio/sentences/<key>.mp3 or falls back to the browser voice.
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
          return (
            <li
              key={sentence.order}
              className="grid gap-2 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 sm:gap-4"
            >
              <p className="text-lg text-ink">{sentence.bn}</p>
              <div className="flex items-start gap-2">
                <p lang="en" className="whitespace-pre-line text-ink-muted sm:text-lg">
                  {sentence.en}
                </p>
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
            </li>
          );
        })}
      </ol>
    </>
  );
}