/** Lists what is still missing before the game may go to `main`. Runs on pull requests into it. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { findStandIns, findUnreviewed } from './release.ts';
import { ROOT, readDatabase, readLog, readRecordings } from './voice/files.ts';
import { findUnfinishedVoices } from './voice/log.ts';
import { spokenLines } from './content/spoken.ts';

const read = (file: string) => readFileSync(join(ROOT, file), 'utf8');
const { version } = z.object({ version: z.string() }).parse(JSON.parse(read('package.json')));
const db = readDatabase();
const missing = [
  ...findStandIns(read('art/CREDITS.md')),
  ...findUnreviewed(db, version),
  ...findUnfinishedVoices(spokenLines(db), readRecordings(), readLog()),
];

if (missing.length > 0) {
  console.error(`${String(missing.length)} things are missing before a release:\n`);
  for (const one of missing) console.error(`  ${one}`);
  process.exitCode = 1;
} else {
  console.log('Everything is ready for a release.');
}
