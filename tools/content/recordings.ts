import type { Database } from 'better-sqlite3';
import type { Locale } from '../../src/core/locale.ts';

/** By language, the fingerprint of the sound file of each line that has one. */
export type Recordings = Record<Locale, Record<string, string>>;

/** A sound file whose name fits no line would never play, so its name must be wrong. */
export function findStrayRecordings(db: Database, recordings: Recordings): string[] {
  const exists = db.prepare('SELECT 1 FROM line WHERE id = ?').pluck();
  return Object.entries(recordings).flatMap(([locale, lines]) =>
    Object.keys(lines)
      .filter((line) => exists.get(line) === undefined)
      .map((line) => `public/voice/${locale}/${line}.mp3 belongs to no line`),
  );
}
