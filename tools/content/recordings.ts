import { existsSync, readdirSync } from 'node:fs';
import { join, parse } from 'node:path';
import type { Database } from 'better-sqlite3';
import { LOCALES, type Locale } from '../../src/core/locale.ts';
import { fingerprint } from '../offline.ts';

/** By language, the fingerprint of the sound file of each line that has one. */
export type Recordings = Record<Locale, Record<string, string>>;

/**
 * The lines that have a sound file, so the game never asks for one that isn't there. Each comes with
 * a fingerprint, so a device that saved the old recording fetches a new one.
 */
export function listRecordings(folder: string): Recordings {
  const listOne = (locale: Locale) => {
    const files = join(folder, locale);
    if (!existsSync(files)) return {};
    return Object.fromEntries(
      readdirSync(files)
        .filter((file) => file.endsWith('.mp3'))
        .sort()
        .map((file) => [parse(file).name, fingerprint(join(files, file))]),
    );
  };
  return Object.fromEntries(LOCALES.map((locale) => [locale, listOne(locale)])) as Recordings;
}

/** A sound file whose name fits no line would never play, so its name must be wrong. */
export function findStrayRecordings(db: Database, recordings: Recordings): string[] {
  const exists = db.prepare('SELECT 1 FROM line WHERE id = ?').pluck();
  return Object.entries(recordings).flatMap(([locale, lines]) =>
    Object.keys(lines)
      .filter((line) => exists.get(line) === undefined)
      .map((line) => `public/voice/${locale}/${line}.mp3 belongs to no line`),
  );
}
