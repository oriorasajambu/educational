/** Makes a sound file for every spoken line that has none, or that has changed since. */
import {
  readLines,
  readLog,
  readRecordings,
  readSettings,
  writeLog,
  writeRecording,
} from './files.ts';
import { requestFor, signedIn, speak } from './google.ts';
import { forget, linesToRecord, updateLog } from './log.ts';

const lines = readLines();
const settings = readSettings();
const todo = linesToRecord(lines, readRecordings(), readLog());
const characters = todo.reduce((sum, { caption }) => sum + caption.length, 0);
console.log(`${String(todo.length)} lines to record, ${String(characters)} characters.`);

if (todo.length > 0 && !process.argv.includes('--count')) {
  const access = await signedIn();
  // One at a time: a mistake shows on the first line, before the rest is asked for.
  for (const line of todo) {
    const { id, locale, caption } = line;
    writeRecording(locale, id, await speak(requestFor(caption, locale, settings), access));
    writeLog(updateLog(lines, readRecordings(), forget(readLog(), line)));
    console.log(`  ${locale}/${id}: ${caption}`);
  }
  console.log('\nListen to them in public/voice. Delete one that sounds wrong and run this again.');
}
