import Database from 'better-sqlite3';
import { LOCALES, type Locale } from '../../src/core/locale.ts';
import type { Content } from './read.ts';

/** Fills an SQLite database in memory. The schema refuses unknown places, foods and habitats. */
export function openDatabase(content: Content): Database.Database {
  const db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  db.exec(content.schema);

  const into = (table: string, ...columns: string[]) => {
    const statement = db.prepare(
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
    );
    return (...values: (string | number)[]) => {
      try {
        statement.run(...values);
      } catch (error) {
        throw new Error(`${table} (${values.join(', ')})`, { cause: error });
      }
    };
  };

  const addLocale = into('locale', 'id');
  const addLine = into('line', 'id', 'locale', 'caption');
  const addPlace = into('place', 'id', 'sort', 'bubble');
  const addFood = into('food', 'id', 'sort');
  const addHabitat = into('habitat', 'id');
  const addAnimal = into('animal', 'id', 'scientific_name', 'habitat_id', 'status');
  const addQuestionName = into('question_name', 'animal_id', 'locale', 'name');
  const addAnimalPlace = into('animal_place', 'animal_id', 'place_id');
  const addAnimalFood = into('animal_food', 'animal_id', 'food_id', 'role');
  const addFactSource = into('fact_source', 'animal_id', 'topic_id', 'source_url');
  const addSource = db.prepare(
    'INSERT INTO source (url, title, publisher, read_on) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING',
  );

  const addLines = (prefix: string, lines: Record<string, Record<Locale, string>>) => {
    for (const [name, captions] of Object.entries(lines))
      for (const locale of LOCALES) addLine(`${prefix}.${name}`, locale, captions[locale]);
  };

  for (const locale of LOCALES) addLocale(locale);
  addLines('phrase', content.phrases);
  addLines('label', content.labels);
  addLines('grown-ups', content.grownUps);

  Object.entries(content.places).forEach(([id, { bubble, name, miss }], sort) => {
    addPlace(id, sort, Number(bubble));
    addLines(`place.${id}`, { name, miss });
  });
  Object.entries(content.foods).forEach(([id, { name, miss }], sort) => {
    addFood(id, sort);
    addLines(`food.${id}`, { name, miss });
  });
  for (const [id, { here }] of Object.entries(content.habitats)) {
    addHabitat(id);
    addLines(`habitat.${id}`, { here });
  }

  for (const [id, animal] of Object.entries(content.animals)) {
    addAnimal(id, animal.scientificName, animal.habitat, animal.status);
    addLines(`animal.${id}`, animal.lines);
    if (animal.note) addLines(`animal.${id}`, { note: animal.note });
    for (const locale of LOCALES) addQuestionName(id, locale, animal.questionName[locale]);
    for (const place of animal.places) addAnimalPlace(id, place);
    for (const [food, role] of Object.entries(animal.foods)) addAnimalFood(id, food, role);
    for (const { url, title, publisher, readOn, topics } of animal.sources) {
      addSource.run(url, title, publisher, readOn);
      for (const topic of topics) addFactSource(id, topic, url);
    }
  }
  return db;
}
