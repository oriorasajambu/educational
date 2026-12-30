/** Marks recordings as heard: `npm run voice:heard -- id` or `npm run voice:heard -- id/phrase.who`. */
import { LOCALES } from '../../src/core/locale.ts';
import { readLines, readLog, readRecordings, writeLog } from './files.ts';
import { linesToRecord, markHeard, updateLog } from './log.ts';

const wanted = process.argv.slice(2);
const lines = readLines();
const recordings = readRecordings();
const log = updateLog(lines, recordings, readLog());
const outOfDate = new Set(linesToRecord(lines, recordings, log).map(name));
const chosen = lines.filter(
  (line) =>
    (wanted.includes(line.locale) || wanted.includes(name(line))) && !outOfDate.has(name(line)),
);

if (chosen.length === 0) {
  console.error(`Say what you heard: ${LOCALES.join(' or ')}, or one line like id/phrase.who.`);
  process.exitCode = 1;
} else {
  writeLog(markHeard(log, chosen));
  console.log(`${String(chosen.length)} recordings are marked as heard.`);
}

function name({ locale, id }: { locale: string; id: string }) {
  return `${locale}/${id}`;
}
