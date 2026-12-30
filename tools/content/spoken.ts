import type { Database } from 'better-sqlite3';
import type { Locale } from '../../src/core/locale.ts';

export interface SpokenLine {
  id: string;
  locale: Locale;
  caption: string;
}

/**
 * Every line the game says out loud. The names of places and foods are only shown, because the
 * lines around them already say them in a whole sentence.
 */
export const spokenLines = (db: Database): SpokenLine[] =>
  db
    .prepare<[], SpokenLine>(
      `SELECT line.id, locale, caption FROM line
       LEFT JOIN animal ON line.id LIKE 'animal.' || animal.id || '.%'
       WHERE line.id NOT LIKE 'label.%' AND line.id NOT LIKE 'grown-ups.%'
         AND line.id NOT LIKE 'place.%.name' AND line.id NOT LIKE 'food.%.name'
         AND line.id NOT LIKE 'animal.%.note' AND coalesce(status, '') <> 'draft'
       ORDER BY locale DESC, line.id`,
    )
    .all();
