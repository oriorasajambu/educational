import type { Animal } from '../content';
import type { Result } from './history';
import { shuffle, type Random } from './random';

export const EXPEDITION_LENGTH = 5;
const MOST_NEW = 3;

/**
 * Chooses the animals of one expedition. It starts with one the child already knows, brings at most
 * 3 new ones, and fills up with animals the child missed, then with those seen longest ago. Two
 * from the same place follow each other only when no order avoids it.
 */
export function planExpedition(
  animals: readonly Animal[],
  results: readonly Result[],
  random: Random,
): Animal[] {
  const last = new Map(results.map((result) => [result.animal, result]));
  const isNew = ({ id }: Animal) => !last.has(id);
  const missed = ({ id }: Animal) => last.get(id)?.firstTry === false;

  const fresh = shuffle(animals.filter(isNew), random);
  const known = animals
    .filter((animal) => !isNew(animal))
    .sort(
      (a, b) =>
        Number(missed(b)) - Number(missed(a)) ||
        (last.get(a.id)?.at ?? 0) - (last.get(b.id)?.at ?? 0),
    );

  // The first expeditions have too few known animals, so then more new ones may come.
  const length = Math.min(EXPEDITION_LENGTH, animals.length);
  const knownSize = Math.min(known.length, Math.max(length - fresh.length, length - MOST_NEW));
  const chosen = [...known.slice(0, knownSize), ...fresh.slice(0, length - knownSize)];

  const easy = chosen.filter((animal) => !isNew(animal) && !missed(animal));
  const first = easy[0] ?? chosen.find((animal) => !isNew(animal));
  return spread(shuffle(chosen, random), first);
}

/** The order with the fewest neighbours from the same place, keeping `first` in front. */
function spread(animals: Animal[], first: Animal | undefined): Animal[] {
  let best = animals;
  let fewest = Infinity;
  for (const order of orders(animals)) {
    if (first && order[0] !== first) continue;
    const clashes = countClashes(order);
    if (clashes < fewest) [best, fewest] = [order, clashes];
    if (clashes === 0) break;
  }
  return best;
}

/** How often an animal comes right after one from the same place. */
export const countClashes = (order: readonly Animal[]) =>
  order.filter((animal, i) => animal.places.some((place) => order[i - 1]?.places.includes(place)))
    .length;

/** Every order of a few items; an expedition has at most 5 animals, so at most 120. */
export function* orders<T>(items: readonly T[]): Generator<T[]> {
  if (items.length === 0) yield [];
  for (const [i, item] of items.entries())
    for (const rest of orders([...items.slice(0, i), ...items.slice(i + 1)])) yield [item, ...rest];
}
