import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { z } from 'zod';
import type { Locale } from '../../src/core/locale.ts';

const text = z.string().trim().min(1);
const translated = z.strictObject({ id: text, en: text } satisfies Record<Locale, z.ZodType>);

const placesFile = z.record(
  text,
  z.strictObject({ bubble: z.boolean().default(false), name: translated, miss: translated }),
);
const foodsFile = z.record(text, z.strictObject({ name: translated, miss: translated }));
const habitatsFile = z.record(text, z.strictObject({ here: translated }));
const phrasesFile = z.record(text, translated);

const animalFile = z.strictObject({
  scientificName: text,
  status: z.enum(['draft', 'sourced', 'reviewed']),
  habitat: text,
  places: z.array(text),
  foods: z.record(text, z.enum(['main', 'also', 'never'])),
  questionName: translated,
  /** Something a grown-up may wonder about. It is shown on their page and never spoken. */
  note: translated.optional(),
  lines: z.strictObject({
    name: translated,
    ask: translated,
    clue: translated,
    home: translated,
    'ask-food': translated,
    'food-clue': translated,
    eats: translated,
    fun: translated,
    rarity: translated,
  }),
  sources: z.array(
    z.strictObject({
      url: z.url({ protocol: /^https$/ }),
      title: text,
      publisher: text,
      readOn: z.iso.date(),
      topics: z.array(z.enum(['place', 'food', 'habitat', 'fun', 'rarity'])).min(1),
    }),
  ),
});

export interface Content {
  schema: string;
  places: z.output<typeof placesFile>;
  foods: z.output<typeof foodsFile>;
  habitats: z.output<typeof habitatsFile>;
  /** Spoken sentences that belong to no animal, place or food. */
  phrases: z.output<typeof phrasesFile>;
  /** Words for screen readers, on buttons that show only a picture. They are never spoken. */
  labels: z.output<typeof phrasesFile>;
  /** The text of the pages for grown-ups. It is never spoken either. */
  grownUps: z.output<typeof phrasesFile>;
  animals: Record<string, z.output<typeof animalFile>>;
}

/** Reads the text files. A missing translation, an unknown key or a bad date stops here. */
export function readContent(folder: string): Content {
  const read = <T extends z.ZodType>(file: string, shape: T): z.output<T> => {
    const result = shape.safeParse(JSON.parse(readFileSync(join(folder, file), 'utf8')));
    if (result.success) return result.data;
    throw new Error(`content/${file}\n${z.prettifyError(result.error)}`);
  };
  const animalFiles = readdirSync(join(folder, 'animals')).filter((file) => file.endsWith('.json'));

  return {
    schema: readFileSync(join(folder, 'schema.sql'), 'utf8'),
    places: read('places.json', placesFile),
    foods: read('foods.json', foodsFile),
    habitats: read('habitats.json', habitatsFile),
    phrases: read('phrases.json', phrasesFile),
    labels: read('labels.json', phrasesFile),
    grownUps: read('grown-ups.json', phrasesFile),
    animals: Object.fromEntries(
      animalFiles
        .sort()
        .map((file) => [basename(file, '.json'), read(join('animals', file), animalFile)]),
    ),
  };
}
