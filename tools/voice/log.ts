import { z } from 'zod';
import type { Recordings } from '../content/recordings.ts';
import type { SpokenLine } from '../content/spoken.ts';

const entry = z.strictObject({
  /** The words that were recorded. When the line changes, the recording is out of date. */
  caption: z.string(),
  /** The fingerprint of the sound file, so a replaced file has to be heard again. */
  file: z.string(),
  heard: z.boolean(),
});
export const logFile = z.strictObject({
  id: z.record(z.string(), entry),
  en: z.record(z.string(), entry),
});
/** What is known about each sound file. The tools write it; nobody edits it by hand. */
export type Log = z.output<typeof logFile>;

/** The lines without a sound file, or with one that says older words. */
export const linesToRecord = (lines: SpokenLine[], recordings: Recordings, log: Log) =>
  lines.filter(({ id, locale, caption }) => {
    const file = recordings[locale][id];
    const known = log[locale][id];
    return file === undefined || (known?.file === file && known.caption !== caption);
  });

/**
 * Brings the log up to date with the sound files. A file that somebody put there or replaced by
 * hand, like a human recording, is taken to say the line as it is now, and has to be heard.
 */
export function updateLog(lines: SpokenLine[], recordings: Recordings, log: Log): Log {
  const next: Log = { id: {}, en: {} };
  for (const { id, locale, caption } of lines) {
    const file = recordings[locale][id];
    if (file === undefined) continue;
    const known = log[locale][id];
    next[locale][id] = known?.file === file ? known : { caption, file, heard: false };
  }
  return next;
}

/** The log without one line, because what it knew was about the old file. */
export const forget = (log: Log, { id, locale }: Pick<SpokenLine, 'id' | 'locale'>): Log => ({
  ...log,
  [locale]: Object.fromEntries(Object.entries(log[locale]).filter(([line]) => line !== id)),
});

export function markHeard(log: Log, lines: Pick<SpokenLine, 'id' | 'locale'>[]): Log {
  const next = structuredClone(log);
  for (const { id, locale } of lines) {
    const known = next[locale][id];
    if (known) known.heard = true;
  }
  return next;
}

/** What still keeps the voices from being released. */
export function findUnfinishedVoices(
  lines: SpokenLine[],
  recordings: Recordings,
  log: Log,
): string[] {
  const current = updateLog(lines, recordings, log);
  return lines.flatMap(({ id, locale, caption }) => {
    const known = current[locale][id];
    if (!known) return [`${locale}/${id} has no recording`];
    if (known.caption !== caption) return [`${locale}/${id} still says "${known.caption}"`];
    return known.heard ? [] : [`${locale}/${id} has not been heard by a person`];
  });
}
