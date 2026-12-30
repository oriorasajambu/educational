import type { Database } from 'better-sqlite3';
import type { Locale } from '../../src/core/locale.ts';

/** A sound file whose name fits no line would never play, so its name must be wrong. */
export function findStrayRecordings(db: Database, recordings: Record<Locale, string[]>): string[] {
  const exists = db.prepare('SELECT 1 FROM line WHERE id = ?').pluck();
  return Object.entries(recordings).flatMap(([locale, lines]) =>
    lines
      .filter((line) => exists.get(line) === undefined)
      .map((line) => `public/voice/${locale}/${line}.mp3 belongs to no line`),
  );
}
