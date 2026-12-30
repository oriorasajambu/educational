// @vitest-environment node
import { expect, it } from 'vitest';
import facts from '../generated/facts.json';
import type { Answer } from './history';
import { progressOf } from './progress';

const picks = (animal: string, place: string[], food: string[], at = 1): Answer[] =>
  [place, food].flatMap((choices, i) =>
    choices.map((choice, tries) => ({
      ...{ id: `${animal}-${String(at)}-${choice}`, round: `${animal}-${String(at)}`, animal },
      ...{ phase: i ? ('food' as const) : ('place' as const), choice, at },
      ...{ right: tries === choices.length - 1, attempt: tries + 1 },
    })),
  );
const goals = (answers: Answer[]) =>
  Object.fromEntries(progressOf(answers, facts).goals.map(({ id, done }) => [id, done]));

it('starts at nothing', () => {
  const { animals } = progressOf([], facts);
  expect(Object.values(goals([]))).toEqual([0, 0, 0, 0]);
  expect(new Set(animals.map(({ progress }) => progress))).toEqual(new Set(['not-yet']));
});

it('counts what was right on the first try, once', () => {
  const answers = [
    ...picks('harimau', ['sumatra'], ['biji', 'daging']),
    ...picks('harimau', ['sumatra'], ['daging'], 2),
    ...picks('bekantan', ['jawa', 'kalimantan'], ['daun']),
    ...picks('jalak-bali', ['bali'], []),
  ];
  expect(goals(answers)).toEqual({
    'animals-found': 2,
    'places-right': 2,
    'foods-right': 2,
    'habitats-heard': 2,
  });
  expect(progressOf(answers, facts).animals).toEqual([
    { id: 'bekantan', progress: 'later' },
    { id: 'harimau', progress: 'first-try' },
    { id: 'jalak-bali', progress: 'not-yet' },
  ]);
});
