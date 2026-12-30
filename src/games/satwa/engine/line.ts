import type { Question } from './round';

/** The line that goes with a question as it stands now, by its id in the content. */
export function lineFor({ animal, phase, help, removed, solved }: Question): string {
  const isPlace = phase === 'place';
  if (solved !== null) return `animal.${animal}.${isPlace ? 'home' : 'eats'}`;
  switch (help) {
    case 'none':
      return `animal.${animal}.${isPlace ? 'ask' : 'ask-food'}`;
    case 'retry':
      return `${phase}.${removed.at(-1) ?? ''}.miss`;
    case 'clue':
      return `animal.${animal}.${isPlace ? 'clue' : 'food-clue'}`;
    case 'glow':
      return `phrase.glow-${phase}`;
  }
}
