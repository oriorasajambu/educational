import type { Phase, Step } from './round';

/** One pick, as it is saved. Everything else about a child's progress is worked out from these. */
export interface Answer {
  id: string;
  /** Picks for the same animal in the same expedition share a round. */
  round: string;
  animal: string;
  phase: Phase;
  choice: string;
  right: boolean;
  attempt: number;
  /** Milliseconds since 1970. */
  at: number;
}

/** How one finished animal went. */
export interface Result {
  animal: string;
  /** Both the place and the food were right on the first try. */
  firstTry: boolean;
  /** The child needed the glow, for the place or the food. */
  glowed: boolean;
  at: number;
}

const GLOW_ATTEMPT = 4;
const WINDOW = 5;
const RIGHT_TO_MOVE_UP = 4;
const GLOWS_TO_MOVE_DOWN = 2;

/** The finished animals, oldest first. An animal counts once its food was found. */
export function resultsOf(answers: readonly Answer[]): Result[] {
  const rounds = new Map<string, Answer[]>();
  for (const answer of answers)
    rounds.set(answer.round, [...(rounds.get(answer.round) ?? []), answer]);
  return [...rounds.values()]
    .flatMap((picks) => {
      const fed = picks.find(({ phase, right }) => phase === 'food' && right);
      if (!fed) return [];
      return {
        animal: fed.animal,
        firstTry: picks.every(({ right }) => right),
        glowed: picks.some(({ attempt }) => attempt >= GLOW_ATTEMPT),
        at: fed.at,
      };
    })
    .sort((a, b) => a.at - b.at);
}

/**
 * The step a child is on: 2, 4 or 8 islands. It moves up after 4 of the last 5 animals were right
 * on the first try, and down after 2 in a row needed the glow. Each step starts with a clean slate.
 */
export function stepOf(results: readonly Result[]): Step {
  let step: Step = 1;
  let seen: Result[] = [];
  for (const result of results) {
    seen = [...seen, result].slice(-WINDOW);
    const stuck =
      seen.length >= GLOWS_TO_MOVE_DOWN &&
      seen.slice(-GLOWS_TO_MOVE_DOWN).every(({ glowed }) => glowed);
    const ready = seen.filter(({ firstTry }) => firstTry).length >= RIGHT_TO_MOVE_UP;
    const next: Step = stuck ? lower(step) : ready ? higher(step) : step;
    if (next !== step) seen = [];
    step = next;
  }
  return step;
}
const lower = (step: Step): Step => (step === 3 ? 2 : 1);
const higher = (step: Step): Step => (step === 1 ? 2 : 3);

/** The animals with a page in the journal. */
export const foundAnimals = (results: readonly Result[]): Set<string> =>
  new Set(results.map(({ animal }) => animal));
