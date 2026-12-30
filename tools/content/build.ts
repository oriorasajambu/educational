/** Checks the content and writes it as JSON for the site. Runs before every command that needs it. */
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, parse } from 'node:path';
import { findProblems } from './checks.ts';
import { openDatabase } from './database.ts';
import { exportFacts, exportLines, exportSources } from './export.ts';
import { findMissingPictures, type Pictures } from './pictures.ts';
import { findStrayRecordings } from './recordings.ts';
import { LOCALES, type Locale } from '../../src/core/locale.ts';
import { readContent } from './read.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const OUT = join(ROOT, 'src', 'games', 'satwa', 'generated');

const db = openDatabase(readContent(join(ROOT, 'content')));
const recordings = Object.fromEntries(
  LOCALES.map((locale) => [locale, listRecordings(join(ROOT, 'public', 'voice', locale))]),
) as Record<Locale, string[]>;
const pictures: Pictures = {
  animals: listPictures(join(ROOT, 'public', 'art', 'animals')),
  foods: listPictures(join(ROOT, 'public', 'art', 'foods')),
};
const problems = [
  ...findProblems(db),
  ...findStrayRecordings(db, recordings),
  ...findMissingPictures(db, pictures),
];

if (problems.length > 0) {
  console.error(`The content has ${String(problems.length)} problems:\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exitCode = 1;
} else {
  mkdirSync(OUT, { recursive: true });
  const write = (name: string, data: unknown) => {
    writeFileSync(join(OUT, `${name}.json`), `${JSON.stringify(data, null, 2)}\n`);
  };
  const facts = exportFacts(db);
  write('facts', facts);
  write('sources', exportSources(db));
  write('recordings', recordings);
  write('pictures', pictures);
  for (const locale of LOCALES) write(`lines.${locale}`, exportLines(db, locale));
  console.log(`The content is fine: ${String(facts.animals.length)} animals.`);
}

/** The lines that have a sound file, so the game never asks for one that isn't there. */
function listRecordings(folder: string): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((file) => file.endsWith('.mp3'))
    .map((file) => file.slice(0, -'.mp3'.length))
    .sort();
}

/** Pictures may be of any kind, so replacing a drawing with a photo-like one needs no code. */
function listPictures(folder: string): Record<string, string> {
  return Object.fromEntries(
    readdirSync(folder)
      .sort()
      .map((file) => [parse(file).name, file]),
  );
}
