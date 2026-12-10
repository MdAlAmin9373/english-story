"use client";

import { remainingLabel } from "@/features/progress/labels";
import { useQuizProgress } from "./QuizProgress";

// Chapters complete themselves on the server once every item is solved
// (see completeIfDone in ../actions), so this only shows the status.
export function CompleteChapterButton({ completed }: { chapterId: string; completed: boolean }) {
  const progress = useQuizProgress();

  if (completed || progress.done) {
    return (
      <p role="status" className="font-semibold text-success">
        ✓ অধ্যায় সম্পন্ন হয়েছে
      </p>
    );
  }

  return (
    <p className="text-sm text-ink-muted">
      {remainingLabel(progress)} — শেষ করতে সবগুলো সঠিক করুন।
    </p>
  );
}