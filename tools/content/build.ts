/** Checks the content and writes it as JSON for the site. Runs before every command that needs it. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { findProblems } from './checks.ts';
import { openDatabase } from './database.ts';
import { exportFacts, exportLines, exportSources } from './export.ts';
import { LOCALES, readContent } from './read.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const OUT = join(ROOT, 'src', 'games', 'satwa', 'generated');

const db = openDatabase(readContent(join(ROOT, 'content')));
const problems = findProblems(db);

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
  for (const locale of LOCALES) write(`lines.${locale}`, exportLines(db, locale));
  console.log(`The content is fine: ${String(facts.animals.length)} animals.`);
}
