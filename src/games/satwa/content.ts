import type { Locale } from '../../core/locale.ts';

/** The shape of the files that `npm run content` writes from `content/`. */

export interface Place {
  id: string;
  /** The Indonesian name, which the map shows in every language. */
  sign: string;
  /** Too small to press on the map, so it is drawn enlarged in a bubble. */
  bubble: boolean;
}

export interface Animal {
  id: string;
  scientificName: string;
  /** The full name, which the journal shows and says in every language. */
  names: Record<Locale, string>;
  habitat: string;
  /** Every place where it lives. Each one is a right answer. */
  places: string[];
  /** The right food card. */
  food: string;
  /** Foods it never eats, the only ones that may be offered beside the right card. */
  wrongFoods: string[];
}

export interface Facts {
  places: Place[];
  animals: Animal[];
}

/** Every sentence of the game in one language, like `animal.harimau.ask`. */
export type Lines = Record<string, string>;

/** What only the grown-ups page shows, by animal. */
export type About = Record<
  string,
  {
    note?: Record<Locale, string>;
    sources: { title: string; publisher: string; url: string }[];
  }
>;
