// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { Animal, Facts } from '../content';
import realFacts from '../generated/facts.json';
import { countClashes, EXPEDITION_LENGTH, orders, planExpedition } from './expedition';
import linesEn from '../generated/lines.en.json';
import linesId from '../generated/lines.id.json';
import { foundAnimals, resultsOf, stepOf, type Answer, type Result } from './history';
import { linesFor } from './line';
import { createRandom } from './random';
import { askFood, askPlace, CHOICES, pick, stateOf, type Question, type Step } from './round';

const STEPS: Step[] = [1, 2, 3];
const animal = (id: string, places: string[]): Animal => ({
  id,
  scientificName: id,
  names: { id, en: id },
  habitat: 'hutan-hujan',
  places,
  food: 'buah',
  wrongFoods: ['daging', 'ikan', 'cacing'],
});

/** 15 made-up animals in the 8 real places. Every fifth one lives in two places. */
const facts: Facts = {
  places: realFacts.places,
  animals: Array.from({ length: 15 }, (_, i) => {
    const place = (n: number) => realFacts.places[n % 8]?.id ?? '';
    return animal(`animal-${String(i)}`, i % 5 === 0 ? [place(i), place(i + 3)] : [place(i)]);
  }),
};
const two = animal('two-islands', ['sumatra', 'kalimantan']);
const pickAll = (question: Question, choices: string[]) =>
  choices.reduce((now, choice) => pick(now, choice).question, question);

describe('a question', () => {
  it('helps a little more after each miss, and never ends in failure', () => {
    let question = askPlace(two, facts, 3, createRandom(1));
    const helps = ['jawa', 'bali', 'papua', 'maluku'].map((choice) => {
      question = pick(question, choice).question;
      return question.help;
    });
    expect(helps).toEqual(['retry', 'clue', 'glow', 'glow']);
    expect(pick(question, 'sumatra')).toMatchObject({
      question: { solved: 'sumatra' },
      picked: { right: true, attempt: 5 },
    });
  });

  it('accepts every place where the animal lives', () => {
    for (const place of two.places)
      expect(pick(askPlace(two, facts, 3, createRandom(1)), place).question.solved).toBe(place);
  });

  it('ignores a choice that is gone, unknown or too late', () => {
    const missed = pick(askPlace(two, facts, 3, createRandom(1)), 'jawa').question;
    expect(pick(missed, 'jawa')).toEqual({ question: missed, picked: null });
    expect(pick(missed, 'atlantis')).toEqual({ question: missed, picked: null });
    const solved = pickAll(missed, ['sumatra']);
    expect(pick(solved, 'bali')).toEqual({ question: solved, picked: null });
  });

  it('is always fair, in thousands of random games', () => {
    const unfair: string[] = [];
    for (let seed = 0; seed < 2000; seed++) {
      const random = createRandom(seed);
      for (const step of STEPS)
        for (const one of [...facts.animals, ...realFacts.animals]) {
          const place = askPlace(one, facts, step, random);
          const food = askFood(one, step, random);
          const wrongPlaces = place.choices.filter((choice) => !place.right.includes(choice));
          const wrongFoods = food.choices.filter((choice) => choice !== one.food);
          const fair = [
            place.choices.length === CHOICES[step].place,
            new Set(place.choices).size === place.choices.length,
            place.right.length > 0,
            wrongPlaces.every((choice) => !one.places.includes(choice)),
            food.right.join() === one.food,
            food.choices.length === Math.min(CHOICES[step].food, one.wrongFoods.length + 1),
            wrongFoods.every((choice) => one.wrongFoods.includes(choice)),
          ];
          if (fair.includes(false))
            unfair.push(`seed ${String(seed)}, step ${String(step)}, ${one.id}: ${fair.join()}`);
        }
    }
    // One comparison for all of them, because thousands take seconds.
    expect(unfair).toEqual([]);
  });

  it('puts the right card in every position', () => {
    const [harimau] = realFacts.animals;
    if (!harimau) throw new Error('no animals');
    const positions = Array.from({ length: 60 }, (_, seed) =>
      askFood(harimau, 3, createRandom(seed)).choices.indexOf(harimau.food),
    );
    expect(new Set(positions)).toEqual(new Set([0, 1, 2]));
  });
});

describe('a choice', () => {
  const states = (question: Question) =>
    ['sumatra', 'kalimantan', 'jawa', 'bali', 'papua'].map((place) => stateOf(question, place));
  const first = askPlace(two, facts, 3, createRandom(1));

  it('glows after three misses, when it is right', () => {
    expect(states(pickAll(first, ['jawa', 'bali']))).toEqual([
      ...['open', 'open', 'gone', 'gone', 'open'],
    ]);
    expect(states(pickAll(first, ['jawa', 'bali', 'papua']))).toEqual([
      ...['glowing', 'glowing', 'gone', 'gone', 'gone'],
    ]);
  });
  it('lights up in every place where the animal lives, once one was found', () => {
    expect(states(pickAll(first, ['jawa', 'sumatra']))).toEqual([
      ...['found', 'found', 'quiet', 'quiet', 'quiet'],
    ]);
  });
});

describe('the line for a question', () => {
  it('exists in both languages, whatever the child picks', () => {
    for (const lines of [linesId, linesEn])
      for (const one of realFacts.animals)
        for (const step of STEPS)
          for (const first of [
            askPlace(one, realFacts, step, createRandom(step)),
            askFood(one, step, createRandom(step)),
          ]) {
            const { choices, right } = first;
            const wrong = choices.filter((choice) => !right.includes(choice));
            const moments = [
              first,
              ...choices.map((choice) => pickAll(first, [choice])),
              ...[1, 2, 3].map((misses) => pickAll(first, wrong.slice(0, misses))),
            ];
            for (const line of moments.flatMap(linesFor)) expect(lines).toHaveProperty([line]);
          }
  });

  it('follows the help the child gets', () => {
    const [bekantan] = realFacts.animals;
    if (!bekantan) throw new Error('no animals');
    const first = askPlace(bekantan, realFacts, 3, createRandom(1));
    const picks = ['jawa', 'bali', 'papua', 'kalimantan'];
    expect(picks.map((_, i) => linesFor(pickAll(first, picks.slice(0, i + 1))).join())).toEqual([
      'place.jawa.miss',
      'animal.bekantan.clue',
      'phrase.glow-place',
      'animal.bekantan.home',
    ]);
  });
});

const result = (overrides: Partial<Result> = {}): Result => ({
  animal: 'animal-1',
  firstTry: true,
  glowed: false,
  at: 0,
  ...overrides,
});
const good = result();
const miss = result({ firstTry: false });
const glow = result({ firstTry: false, glowed: true });

describe('the steps', () => {
  it('start with 2 islands', () => {
    expect(stepOf([])).toBe(1);
  });
  it('move up after 4 of the last 5 were right on the first try', () => {
    expect(stepOf([good, good, good])).toBe(1);
    expect(stepOf([good, miss, good, good, good])).toBe(2);
    expect(stepOf([good, miss, good, miss, good, good])).toBe(1);
  });
  it('begin again at each step, so nobody jumps two at once', () => {
    expect(stepOf([good, good, good, good, good])).toBe(2);
    expect(stepOf(Array<Result>(8).fill(good))).toBe(3);
    expect(stepOf(Array<Result>(30).fill(good))).toBe(3);
  });
  it('move down after 2 in a row needed the glow, but never below the first', () => {
    const atThree = Array<Result>(8).fill(good);
    expect(stepOf([...atThree, glow])).toBe(3);
    expect(stepOf([...atThree, glow, good, glow])).toBe(3);
    expect(stepOf([...atThree, glow, glow])).toBe(2);
    expect(stepOf([...atThree, glow, glow, glow, glow, glow, glow])).toBe(1);
  });
});

describe('the results', () => {
  let count = 0;
  const answer = (round: string, overrides: Partial<Answer>): Answer => ({
    id: String(count++),
    round,
    animal: `animal-${round}`,
    phase: 'place',
    choice: 'x',
    right: true,
    attempt: 1,
    at: count,
    ...overrides,
  });

  it('count an animal once it was fed, oldest first', () => {
    const answers = [
      answer('b', { at: 5 }),
      answer('b', { phase: 'food', at: 6 }),
      answer('a', { right: false, at: 1 }),
      answer('a', { attempt: 2, at: 2 }),
      answer('a', { phase: 'food', at: 3 }),
      answer('left-halfway', { at: 7 }),
    ];
    expect(resultsOf(answers)).toEqual([
      { animal: 'animal-a', firstTry: false, glowed: false, at: 3 },
      { animal: 'animal-b', firstTry: true, glowed: false, at: 6 },
    ]);
    expect(foundAnimals(resultsOf(answers))).toEqual(new Set(['animal-a', 'animal-b']));
  });

  it('know when the glow was needed', () => {
    const picks = [1, 2, 3].map((attempt) => answer('c', { right: false, attempt }));
    const [seen] = resultsOf([
      ...picks,
      answer('c', { attempt: 4 }),
      answer('c', { phase: 'food' }),
    ]);
    expect(seen).toMatchObject({ glowed: true, firstTry: false });
  });
});

describe('an expedition', () => {
  const ids = (animals: Animal[]) => animals.map(({ id }) => id);

  it('brings all animals when there are only a few', () => {
    const few = facts.animals.slice(0, 3);
    expect(ids(planExpedition(few, [], createRandom(1))).sort()).toEqual(ids(few).sort());
  });

  it('tries each order exactly once', () => {
    const all = [...orders([1, 2, 3, 4, 5])].map((order) => order.join());
    expect(all).toHaveLength(120);
    expect(new Set(all).size).toBe(120);
  });

  it('starts with an animal the child knows well', () => {
    const results = [
      result({ animal: 'animal-1', firstTry: false, at: 1 }),
      result({ animal: 'animal-2', at: 2 }),
    ];
    for (let seed = 0; seed < 100; seed++)
      expect(planExpedition(facts.animals, results, createRandom(seed))[0]?.id).toBe('animal-2');
  });

  it('brings back missed animals before those seen longest ago', () => {
    const results = facts.animals.map(({ id }, i) =>
      result({ animal: id, at: i, firstTry: i !== 9 && i !== 12 }),
    );
    expect(ids(planExpedition(facts.animals, results, createRandom(3))).sort()).toEqual(
      ['animal-0', 'animal-1', 'animal-12', 'animal-2', 'animal-9'].sort(),
    );
  });

  it('keeps its promises over thousands of expeditions', () => {
    for (let seed = 0; seed < 300; seed++) {
      const random = createRandom(seed);
      const results: Result[] = [];
      for (let trip = 0; trip < 10; trip++) {
        const known = foundAnimals(results);
        const plan = planExpedition(facts.animals, results, random);
        const fresh = plan.filter(({ id }) => !known.has(id));

        expect(plan).toHaveLength(EXPEDITION_LENGTH);
        expect(new Set(ids(plan)).size).toBe(EXPEDITION_LENGTH);
        if (known.size >= 2) expect(fresh.length).toBeLessThanOrEqual(3);
        if (known.size > 0) expect(known).toContain(plan[0]?.id);
        if (countClashes(plan) > 0) {
          const others = [...orders(plan)].filter((order) => order[0] === plan[0]);
          expect(Math.min(...others.map(countClashes))).toBe(countClashes(plan));
        }

        for (const { id } of plan)
          results.push(result({ animal: id, firstTry: random() > 0.3, at: results.length }));
      }
    }
  });
});
