import type { Database } from 'better-sqlite3';

/** The file name of each picture, by the id of what it shows. */
export type Pictures = Record<'animals', Record<string, string>>;

/** An animal in the game without a picture would leave a hole in the screen. */
export function findMissingPictures(db: Database, pictures: Pictures): string[] {
  const animals = db
    .prepare<[], string>(`SELECT id FROM animal WHERE status <> 'draft' ORDER BY id`)
    .pluck()
    .all();
  return animals
    .filter((id) => !(id in pictures.animals))
    .map((id) => `${id} has no picture in public/art/animals`);
}
