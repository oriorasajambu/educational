import type { Facts } from '../content';
import { foundAnimals, resultsOf, type Answer } from './history';
import type { Phase } from './round';

export interface Goal {
  id: 'animals-found' | 'places-right' | 'foods-right' | 'habitats-heard';
  done: number;
  all: number;
}
export type AnimalProgress = 'first-try' | 'later' | 'not-yet';

const count = (values: Iterable<string>) => new Set(values).size;

/** What a child has learned so far, for the grown-ups page. */
export function progressOf(answers: readonly Answer[], facts: Facts) {
  const results = resultsOf(answers);
  const found = foundAnimals(results);
  const { animals } = facts;
  const heard = new Set(answers.filter(({ phase }) => phase === 'food').map((a) => a.animal));
  const rightAtOnce = (phase: Phase, possible: Set<string>) =>
    count(
      answers
        .filter((one) => one.phase === phase && one.right && one.attempt === 1)
        .map(({ choice }) => choice)
        .filter((choice) => possible.has(choice)),
    );
  const places = new Set(animals.flatMap((animal) => animal.places));
  const foods = new Set(animals.map(({ food }) => food));

  const goals: Goal[] = [
    {
      id: 'animals-found',
      done: animals.filter(({ id }) => found.has(id)).length,
      all: animals.length,
    },
    { id: 'places-right', done: rightAtOnce('place', places), all: places.size },
    { id: 'foods-right', done: rightAtOnce('food', foods), all: foods.size },
    {
      id: 'habitats-heard',
      done: count(animals.filter(({ id }) => heard.has(id)).map(({ habitat }) => habitat)),
      all: count(animals.map(({ habitat }) => habitat)),
    },
  ];
  const progressOfAnimal = (id: string): AnimalProgress => {
    const last = results.filter(({ animal }) => animal === id).at(-1);
    if (!last) return 'not-yet';
    return last.firstTry ? 'first-try' : 'later';
  };
  return { goals, animals: animals.map(({ id }) => ({ id, progress: progressOfAnimal(id) })) };
}
