import type { Database } from 'better-sqlite3';

/** The file name of each picture, by the id of what it shows. */
export type Pictures = Record<'animals' | 'foods', Record<string, string>>;

/** An animal or a food in the game without a picture would leave a hole in the screen. */
export function findMissingPictures(db: Database, pictures: Pictures): string[] {
  const ids = (query: string) => db.prepare<[], string>(query).pluck().all();
  const needed = {
    animals: ids(`SELECT id FROM animal WHERE status <> 'draft' ORDER BY id`),
    foods: ids('SELECT id FROM food ORDER BY id'),
  };
  return (['animals', 'foods'] as const).flatMap((kind) =>
    needed[kind]
      .filter((id) => !(id in pictures[kind]))
      .map((id) => `${id} has no picture in public/art/${kind}`),
  );
}
