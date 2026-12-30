import type { Explorer } from '../../../core/explorers';
import { useReminder, useSaying } from '../../../core/speech';
import { linesFor } from '../engine/line';
import type { Question } from '../engine/round';

/** What the two screens with a question need. */
export interface QuestionProps {
  question: Question;
  explorer: Explorer;
  onPick: (choice: string) => void;
  onNext: () => void;
  onLeave: () => void;
}

/** Says what goes with the question as it stands now, and once more if the child stays quiet. */
export function useQuestion(question: Question) {
  const lines = linesFor(question);
  const saying = useSaying(...lines);
  useReminder(question.solved === null ? lines.join() : null, saying.repeat);
  return saying;
}
