import type { Question } from './round';

/** The lines that go with a question as it stands now, by their ids in the content. */
export function linesFor(question: Question): string[] {
  const { animal, phase, help, removed, solved, habitat } = question;
  const isPlace = phase === 'place';
  if (solved !== null) return [`animal.${animal}.${isPlace ? 'home' : 'eats'}`];
  switch (help) {
    case 'none':
      return isPlace
        ? [`animal.${animal}.ask`]
        : [`habitat.${habitat}.here`, `animal.${animal}.ask-food`];
    case 'retry':
      return [`${phase}.${removed.at(-1) ?? ''}.miss`];
    case 'clue':
      return [`animal.${animal}.${isPlace ? 'clue' : 'food-clue'}`];
    case 'glow':
      return [`phrase.glow-${phase}`];
  }
}
