import type { Database } from 'better-sqlite3';

/** The files that `art/CREDITS.md` still calls stand-ins. */
export const findStandIns = (credits: string): string[] =>
  credits
    .split('\n')
    .filter((row) => row.startsWith('|') && /\|\s*stand-ins?\b[^|]*\|\s*$/i.test(row))
    .map((row) => `${row.split('|')[1]?.trim() ?? ''}: still a stand-in in art/CREDITS.md`);

/** Before 1.0 the game goes only to children the owner knows, so sourced facts are enough. */
export function findUnreviewed(db: Database, version: string): string[] {
  if (version.startsWith('0.')) return [];
  return db
    .prepare<[], string>(`SELECT id FROM animal WHERE status = 'sourced' ORDER BY id`)
    .pluck()
    .all()
    .map((id) => `${id} was not read by the biology teacher yet`);
}
