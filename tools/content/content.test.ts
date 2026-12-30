// @vitest-environment node
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { findProblems } from './checks.ts';
import { openDatabase } from './database.ts';
import { exportFacts, exportLines, exportAbout } from './export.ts';
import { readContent, type Content } from './read.ts';
import { findMissingPictures } from './pictures.ts';
import { findStrayRecordings } from './recordings.ts';

const REAL = join(import.meta.dirname, '..', '..', 'content');

/** The real content with one thing changed. */
function changed(change: (content: Content) => void) {
  const content = structuredClone(readContent(REAL));
  change(content);
  return openDatabase(content);
}
function animal(content: Content, id: string) {
  const found = content.animals[id];
  if (!found) throw new Error(`no ${id}`);
  return found;
}

describe('the content in this repository', () => {
  it('has no problems', () => {
    expect(findProblems(openDatabase(readContent(REAL)))).toEqual([]);
  });
});

describe('the checks', () => {
  it('want two publishers for every fact', () => {
    const db = changed((content) => {
      const { sources } = animal(content, 'harimau');
      for (const source of sources) source.publisher = 'The same publisher';
    });
    expect(findProblems(db)).toEqual(
      ['food', 'fun', 'habitat', 'place', 'rarity'].map(
        (topic) => `harimau: "${topic}" has 1 of 2 publishers`,
      ),
    );
  });

  it('let a draft wait for its sources, and keep it out of the game', () => {
    const db = changed((content) => {
      Object.assign(animal(content, 'harimau'), { status: 'draft', sources: [] });
    });
    expect(findProblems(db)).toEqual([]);
    expect(exportFacts(db).animals.map(({ id }) => id)).not.toContain('harimau');
  });

  it('refuse a question that names a place, in any language', () => {
    const db = changed((content) => {
      const { lines } = animal(content, 'harimau');
      lines.ask.id = 'Di mana harimau Sumatra tinggal?';
      lines.ask.en = 'Where does the Jawa tiger live?';
    });
    expect(findProblems(db)).toEqual([
      'harimau: the question "Where does the Jawa tiger live?" gives "jawa" away',
      'harimau: the question "Di mana harimau Sumatra tinggal?" gives "sumatra" away',
    ]);
  });

  it('refuse a question that leaves the question name out', () => {
    const db = changed((content) => {
      animal(content, 'jalak-bali').lines.ask.id = 'Di mana burung ini tinggal?';
    });
    expect(findProblems(db)).toEqual(['jalak-bali: the question in "id" doesn\'t say "curik"']);
  });

  it('refuse an animal that lives nowhere', () => {
    const db = changed((content) => {
      animal(content, 'bekantan').places = [];
    });
    expect(findProblems(db)).toEqual(['bekantan: lives nowhere']);
  });

  it('want exactly one right food and enough wrong ones', () => {
    const db = changed((content) => {
      animal(content, 'bekantan').foods = { daun: 'main', buah: 'main', ikan: 'never' };
    });
    expect(findProblems(db)).toEqual([
      'bekantan: has 2 main foods instead of 1',
      'bekantan: needs 2 foods it never eats, has 1',
    ]);
  });

  it('refuse a sound file whose name fits no line', () => {
    const recordings = { id: { 'animal.harimau.ask': 'a1' }, en: { 'animal.tiger.ask': 'b2' } };
    expect(findStrayRecordings(openDatabase(readContent(REAL)), recordings)).toEqual([
      'public/voice/en/animal.tiger.ask.mp3 belongs to no line',
    ]);
  });

  it('refuse an animal or a food in the game without a picture', () => {
    const foods = ['daging', 'buah', 'daun', 'biji', 'serangga', 'cacing'];
    const pictures = {
      animals: { harimau: 'harimau.svg', bekantan: 'bekantan.webp' },
      foods: Object.fromEntries(foods.map((food) => [food, `${food}.svg`])),
    };
    expect(findMissingPictures(openDatabase(readContent(REAL)), pictures)).toEqual([
      'jalak-bali has no picture in public/art/animals',
      'ikan has no picture in public/art/foods',
    ]);
  });

  it('refuse a place, food or habitat that does not exist', () => {
    expect(() => changed((content) => animal(content, 'harimau').places.push('atlantis'))).toThrow(
      'animal_place (harimau, atlantis)',
    );
    expect(() =>
      changed((content) => {
        animal(content, 'harimau').foods.permen = 'also';
      }),
    ).toThrow('animal_food (harimau, permen, also)');
    expect(() =>
      changed((content) => {
        animal(content, 'harimau').habitat = 'bulan';
      }),
    ).toThrow('animal (harimau, Panthera tigris sumatrae, bulan, sourced)');
  });
});

describe('reading the files', () => {
  let folder: string;
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'content-'));
    cpSync(REAL, folder, { recursive: true });
  });
  afterEach(() => {
    rmSync(folder, { recursive: true });
  });
  const edit = (file: string, from: string, to: string) => {
    const path = join(folder, file);
    const before = readFileSync(path, 'utf8');
    expect(before).toContain(from);
    writeFileSync(path, before.replace(from, to));
  };

  it('stops when a line is missing in one language', () => {
    edit('phrases.json', '"en": "Who is playing?"', '"fr": "Qui joue ?"');
    expect(() => readContent(folder)).toThrow(/content\/phrases\.json[\s\S]*who\.en/);
  });

  it('stops at a misspelled key', () => {
    edit('animals/harimau.json', '"habitat"', '"habitta"');
    expect(() => readContent(folder)).toThrow(/animals\/harimau\.json[\s\S]*habitta/);
  });
});

describe('what the site gets', () => {
  const db = openDatabase(readContent(REAL));

  it('offers only foods the animal never eats as wrong answers', () => {
    expect(exportFacts(db).animals.find(({ id }) => id === 'jalak-bali')).toEqual({
      id: 'jalak-bali',
      scientificName: 'Leucopsar rothschildi',
      names: { id: 'Jalak Bali', en: 'Bali myna' },
      habitat: 'sabana',
      places: ['bali'],
      food: 'serangga',
      wrongFoods: ['daun', 'ikan'],
    });
  });

  it('keeps the places in the order of the file', () => {
    expect(exportFacts(db).places.map(({ id }) => id)).toEqual(
      Object.keys(readContent(REAL).places),
    );
  });

  it('has the same lines in both languages', () => {
    const id = exportLines(db, 'id');
    const en = exportLines(db, 'en');
    expect(Object.keys(id)).toEqual(Object.keys(en));
    expect(id['animal.harimau.ask']).toBe('Di mana harimau tinggal?');
    expect(en['place.jawa.miss']).toBe('That’s Java. Try another island!');
  });

  it('lists each source once for an animal', () => {
    for (const { sources } of Object.values(exportAbout(db))) {
      const urls = sources.map(({ url }) => url);
      expect(new Set(urls).size).toBe(urls.length);
      expect(urls.length).toBeGreaterThan(1);
    }
  });

  it('keeps a note for grown-ups apart from what a child hears', () => {
    expect(exportAbout(db).bekantan?.note?.en).toContain('Borneo');
    expect(exportAbout(db).harimau?.note).toBeUndefined();
    expect(exportLines(db, 'id')).not.toHaveProperty(['animal.bekantan.note']);
  });
});
