import type { Animal, Facts } from '../content';
import { shuffle, type Random } from './random';

export type Step = 1 | 2 | 3;
export type Phase = 'place' | 'food';
/** What the child gets after 0, 1, 2 and 3 misses. Nobody ever fails. */
export type Help = 'none' | 'retry' | 'clue' | 'glow';

/** How many choices each step shows. Starting values, to be tuned with children. */
export const CHOICES: Record<Step, Record<Phase, number>> = {
  1: { place: 2, food: 2 },
  2: { place: 4, food: 3 },
  3: { place: 8, food: 3 },
};
const HELP: readonly Help[] = ['none', 'retry', 'clue', 'glow'];

/** One question about one animal: where it lives, or what it eats. */
export interface Question {
  animal: string;
  /** Where the animal lives. The food question is asked there. */
  habitat: string;
  phase: Phase;
  choices: string[];
  /** Every choice that is right. An animal can live in more than one place. */
  right: string[];
  /** Picked and wrong, in the order they were picked. */
  removed: string[];
  help: Help;
  /** The right choice the child picked, once they did. */
  solved: string | null;
}

export interface Picked {
  choice: string;
  right: boolean;
  /** 1 for the first try. */
  attempt: number;
}

export function askPlace(animal: Animal, facts: Facts, step: Step, random: Random): Question {
  const places = facts.places.map(({ id }) => id);
  const wrong = places.filter((place) => !animal.places.includes(place));
  const size = CHOICES[step].place;
  const wrongSize = Math.min(size - 1, wrong.length);
  const chosen = new Set([
    ...shuffle(wrong, random).slice(0, wrongSize),
    // With the whole map in play, every place where the animal lives is on it.
    ...shuffle(animal.places, random).slice(0, size >= places.length ? undefined : 1),
  ]);
  return question(
    animal,
    'place',
    size >= places.length ? places : places.filter((place) => chosen.has(place)),
    animal.places,
  );
}

export function askFood(animal: Animal, step: Step, random: Random): Question {
  const wrong = shuffle(animal.wrongFoods, random).slice(0, CHOICES[step].food - 1);
  return question(animal, 'food', shuffle([animal.food, ...wrong], random), [animal.food]);
}

function question(animal: Animal, phase: Phase, choices: string[], right: string[]): Question {
  return {
    animal: animal.id,
    habitat: animal.habitat,
    phase,
    choices,
    right: right.filter((choice) => choices.includes(choice)),
    removed: [],
    help: 'none',
    solved: null,
  };
}

/** Answers a question. A choice that is already gone, or comes too late, changes nothing. */
export function pick(
  question: Question,
  choice: string,
): { question: Question; picked: Picked | null } {
  const { choices, removed, right, solved } = question;
  if (solved !== null || removed.includes(choice) || !choices.includes(choice))
    return { question, picked: null };

  const attempt = removed.length + 1;
  if (right.includes(choice))
    return {
      question: { ...question, solved: choice },
      picked: { choice, right: true, attempt },
    };
  return {
    question: {
      ...question,
      removed: [...removed, choice],
      help: HELP[Math.min(attempt, HELP.length - 1)] ?? 'glow',
    },
    picked: { choice, right: false, attempt },
  };
}

/**
 * How a choice looks. `open` can be picked, `gone` was picked and wrong, `glowing` is the answer
 * after 3 misses, `found` is right, and `quiet` no longer matters.
 */
export type ChoiceState = 'open' | 'gone' | 'glowing' | 'found' | 'quiet';

export function stateOf({ solved, removed, help, right }: Question, choice: string): ChoiceState {
  const isRight = right.includes(choice);
  // An animal that lives in two places lights up both.
  if (solved !== null) return isRight ? 'found' : 'quiet';
  if (removed.includes(choice)) return 'gone';
  return help === 'glow' && isRight ? 'glowing' : 'open';
}
