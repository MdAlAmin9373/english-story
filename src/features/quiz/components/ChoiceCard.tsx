"use client";

import { toBnDigits } from "@/features/stories/labels";
import { AnswerFeedback, OptionList } from "./AnswerParts";
import { HintPanel } from "./HintPanel";
import { useAnswer, type SolvedQuestion } from "./use-answer";

import { Celebration } from "@/features/celebrate/components/Celebration";

export function ChoiceCard({
  number,
  questionId,
  promptBn,
  promptEn,
  options,
  hasHint,
  hint,
  solved,
}: {
  number: number;
  questionId: string;
  promptBn: string;
  promptEn: string;
  options: string[];
  hasHint: boolean;
  hint: string | null; // only when this reader already revealed it
  solved: SolvedQuestion | null;
}) {
  const { chosen, result, error, pending, everSolved, celebration, choose, reset } = useAnswer(questionId, solved);

  return (
    <article className="relative flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
      <Celebration pick={celebration} />
      <header className="flex flex-col gap-1">
        <p className="text-xs text-accent">প্রশ্ন {toBnDigits(number)} · সঠিক উত্তর বাছুন</p>
        <p className="text-ink">{promptBn}</p>
        <p lang="en" className="text-ink-muted">
          {promptEn}
        </p>
      </header>
      <HintPanel
        kind="question"
        id={questionId}
        hasHint={hasHint}
        initialHint={hint}
        solved={everSolved}
      />
      <OptionList
        options={options}
        chosen={chosen}
        result={result}
        pending={pending}
        onChoose={choose}
      />
      <AnswerFeedback
        result={result}
        retryHint="অন্য একটি উত্তর বেছে আবার চেষ্টা করুন"
        error={error}
        pending={pending}
      />
      {result?.correct === true && (
        <button
          type="button"
          onClick={reset}
          className="self-start min-h-11 rounded-lg border border-line-strong px-4 py-2 text-ink hover:border-accent"
        >
          আবার চেষ্টা করুন
        </button>
      )}
    </article>
  );
}
