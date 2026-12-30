import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { LOCALES, type Locale } from '../../src/core/locale.ts';
import { openDatabase } from '../content/database.ts';
import { readContent } from '../content/read.ts';
import { listRecordings } from '../content/recordings.ts';
import { spokenLines } from '../content/spoken.ts';
import { settingsFile } from './google.ts';
import { logFile, type Log } from './log.ts';

export const ROOT = join(import.meta.dirname, '..', '..');
const LOG = join(ROOT, 'content', 'recordings.json');
const VOICE = join(ROOT, 'public', 'voice');

const json = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'));

export const readDatabase = () => openDatabase(readContent(join(ROOT, 'content')));
export const readLines = () => spokenLines(readDatabase());
export const readLog = () => logFile.parse(json(LOG));
export const readSettings = () => settingsFile.parse(json(join(ROOT, 'content', 'voice.json')));
export const readRecordings = () => listRecordings(VOICE);

/** Sorted, so a change shows only the lines that changed. */
export function writeLog(log: Log) {
  const sorted = Object.fromEntries(
    LOCALES.map((locale) => [
      locale,
      Object.fromEntries(Object.entries(log[locale]).sort(([a], [b]) => (a < b ? -1 : 1))),
    ]),
  );
  writeFileSync(LOG, `${JSON.stringify(sorted, null, 2)}\n`);
}

export function writeRecording(locale: Locale, line: string, sound: Buffer) {
  const file = join(VOICE, locale, `${line}.mp3`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, sound);
}
