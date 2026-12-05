"use client";

import { useState, useTransition } from "react";
import { submitAnswer } from "../actions";
import { useQuizProgress } from "./QuizProgress";

// correctIndex is known only after a correct answer (or for a question solved earlier).
import { pickCelebration, type CelebrationPick } from "@/features/celebrate/praise";

export type AnswerState =
  | { correct: true; correctIndex: number; points: number; restored: boolean }
  | { correct: false; attempt: number };

export type SolvedQuestion = { correctIndex: number; points: number };

// The server checks every answer. After a wrong answer the user simply picks again
// (unlimited retries); after a correct one the question is locked. reset() clears a correct
// answer so the reader can practise again; the stored points stay from the first correct attempt.
export function useAnswer(questionId: string, solved: SolvedQuestion | null) {
  const [chosen, setChosen] = useState<number | null>(solved?.correctIndex ?? null);
  const [result, setResult] = useState<AnswerState | null>(
    solved ? { correct: true, ...solved, restored: true } : null,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { markQuestion } = useQuizProgress();
  // Stays true after the first correct answer, even across a reset, so the hint panel keeps
  // hiding the penalty note (the points are already locked).
  const [everSolved, setEverSolved] = useState(solved !== null);
  const [celebration, setCelebration] = useState<CelebrationPick | null>(null);

  function choose(index: number) {
    if (result?.correct || pending) return;
    setChosen(index);
    setResult(null);
    setError(null);
    startTransition(async () => {
      const res = await submitAnswer({ questionId, chosenIndex: index });
      if (!res.ok) {
        setError(res.error);
        setChosen(null);
      } else if (res.correct) {
        setResult({ correct: true, correctIndex: res.correctIndex, points: res.points, restored: false });
        setEverSolved(true);
        setCelebration(pickCelebration());
        markQuestion(questionId, res.points);
      } else {
        setResult({ correct: false, attempt: res.attempt });
      }
    });
  }

  // Clear a solved answer to re-practise. Scoring is untouched: markQuestion already stored
  // the points, and the server derives the same value from the first correct attempt.
  function reset() {
    if (pending) return;
    setChosen(null);
    setResult(null);
    setError(null);
  }

  return { chosen, result, error, pending, everSolved, celebration, choose, reset };
}
