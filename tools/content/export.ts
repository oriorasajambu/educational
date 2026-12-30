import type { Database } from 'better-sqlite3';
import type { About, Facts, Lines } from '../../src/games/satwa/content.ts';
import { LOCALES, type Locale } from '../../src/core/locale.ts';

/** What the game needs to know, the same in every language. Drafts stay out. */
export function exportFacts(db: Database): Facts {
  const ids = (query: string) => db.prepare<string[], string>(query).pluck();
  const placesOf = ids(
    'SELECT place_id FROM animal_place JOIN place ON place.id = place_id WHERE animal_id = ? ORDER BY sort',
  );
  const foodsOf = ids(
    'SELECT food_id FROM animal_food JOIN food ON food.id = food_id WHERE animal_id = ? AND role = ? ORDER BY sort',
  );
  const nameIn = db
    .prepare<[string, Locale], string>('SELECT caption FROM line WHERE id = ? AND locale = ?')
    .pluck();
  const namesOf = (animal: string) =>
    Object.fromEntries(
      LOCALES.map((locale) => [locale, nameIn.get(`animal.${animal}.name`, locale) ?? '']),
    ) as Record<Locale, string>;
  const animals = db
    .prepare<[], { id: string; scientificName: string; habitat: string }>(
      `SELECT id, scientific_name AS scientificName, habitat_id AS habitat
       FROM animal WHERE status <> 'draft' ORDER BY id`,
    )
    .all();

  return {
    places: db
      .prepare<[], { id: string; bubble: number; sign: string }>(
        `SELECT place.id, bubble, caption AS sign
         FROM place JOIN line ON line.id = 'place.' || place.id || '.name' AND locale = 'id'
         ORDER BY sort`,
      )
      .all()
      .map(({ id, bubble, sign }) => ({ id, sign, bubble: bubble === 1 })),
    animals: animals.map((animal) => {
      const [food] = foodsOf.all(animal.id, 'main');
      if (!food) throw new Error(`${animal.id} has no main food`);
      return {
        ...animal,
        names: namesOf(animal.id),
        places: placesOf.all(animal.id),
        food,
        wrongFoods: foodsOf.all(animal.id, 'never'),
      };
    }),
  };
}

export function exportLines(db: Database, locale: Locale): Lines {
  const rows = db
    .prepare<[Locale], [string, string]>(
      `SELECT id, caption FROM line WHERE locale = ? AND id NOT LIKE 'animal.%.note' ORDER BY id`,
    )
    .raw()
    .all(locale);
  return Object.fromEntries(rows);
}

export function exportAbout(db: Database): About {
  const about: About = {};
  const sources = db
    .prepare<[], About[string]['sources'][number] & { animal: string }>(
      `SELECT DISTINCT animal_id AS animal, title, publisher, url
       FROM fact_source JOIN source ON url = source_url JOIN animal ON animal.id = animal_id
       WHERE status <> 'draft' ORDER BY animal, publisher`,
    )
    .all();
  for (const { animal, ...source } of sources)
    (about[animal] ??= { sources: [] }).sources.push(source);

  const notes = db
    .prepare<[], { animal: string; locale: Locale; caption: string }>(
      `SELECT animal.id AS animal, locale, caption
       FROM animal JOIN line ON line.id = 'animal.' || animal.id || '.note'
       WHERE status <> 'draft'`,
    )
    .all();
  for (const { animal, locale, caption } of notes) {
    const one = about[animal];
    if (one) one.note = { ...(one.note ?? { id: '', en: '' }), [locale]: caption };
  }
  return about;
}
