// @vitest-environment node
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Recordings } from '../content/recordings.ts';
import type { SpokenLine } from '../content/spoken.ts';
import { openDatabase } from '../content/database.ts';
import { readContent } from '../content/read.ts';
import { spokenLines } from '../content/spoken.ts';
import { requestFor, speak, type VoiceSettings } from './google.ts';
import {
  findUnfinishedVoices,
  forget,
  linesToRecord,
  markHeard,
  updateLog,
  type Log,
} from './log.ts';

const who: SpokenLine = { id: 'phrase.who', locale: 'id', caption: 'Siapa yang bermain?' };
const nothing: Log = { id: {}, en: {} };
const withFile = (file: string): Recordings => ({ id: { 'phrase.who': file }, en: {} });
const logged = (caption: string, heard: boolean): Log => ({
  id: { 'phrase.who': { caption, file: 'abc', heard } },
  en: {},
});

describe('the spoken lines', () => {
  const content = readContent(join(import.meta.dirname, '..', '..', 'content'));

  it('leave out what is only shown', () => {
    const ids = spokenLines(openDatabase(content)).map(({ id }) => id);
    expect(ids).toContain('animal.harimau.name');
    expect(ids).toContain('place.jawa.miss');
    expect(ids).toContain('habitat.sabana.here');
    for (const id of ['place.jawa.name', 'food.daun.name', 'animal.bekantan.note'])
      expect(ids).not.toContain(id);
    expect(ids.filter((id) => /^(label|grown-ups)\./.test(id))).toEqual([]);
  });

  it('leave out an animal that is still a draft', () => {
    const { harimau } = content.animals;
    if (!harimau) throw new Error('no harimau');
    const animals = { ...content.animals, harimau: { ...harimau, status: 'draft' as const } };
    const ids = spokenLines(openDatabase({ ...content, animals })).map(({ id }) => id);
    expect(ids.filter((id) => id.startsWith('animal.harimau.'))).toEqual([]);
    expect(ids).toContain('animal.bekantan.name');
  });
});

describe('a line', () => {
  it('is recorded when it has no file', () => {
    expect(linesToRecord([who], { id: {}, en: {} }, nothing)).toEqual([who]);
    expect(findUnfinishedVoices([who], { id: {}, en: {} }, nothing)).toEqual([
      'id/phrase.who has no recording',
    ]);
  });

  it('is recorded again when its words changed', () => {
    const log = logged('Siapa kamu?', true);
    expect(linesToRecord([who], withFile('abc'), log)).toEqual([who]);
    expect(findUnfinishedVoices([who], withFile('abc'), log)).toEqual([
      'id/phrase.who still says "Siapa kamu?"',
    ]);
  });

  it('is forgotten once it is recorded again, even if the sound is the same', () => {
    const log = forget(logged('Siapa kamu?', true), who);
    expect(updateLog([who], withFile('abc'), log).id['phrase.who']?.heard).toBe(false);
  });

  it('is finished once it was heard', () => {
    const log = logged(who.caption, false);
    expect(linesToRecord([who], withFile('abc'), log)).toEqual([]);
    expect(findUnfinishedVoices([who], withFile('abc'), log)).toEqual([
      'id/phrase.who has not been heard by a person',
    ]);
    expect(findUnfinishedVoices([who], withFile('abc'), markHeard(log, [who]))).toEqual([]);
  });

  it('keeps a file that somebody recorded, and wants it heard', () => {
    const log = logged('Siapa kamu?', true);
    expect(linesToRecord([who], withFile('human'), log)).toEqual([]);
    expect(updateLog([who], withFile('human'), log).id['phrase.who']).toEqual({
      caption: who.caption,
      file: 'human',
      heard: false,
    });
  });
});

describe('asking Google', () => {
  const settings: VoiceSettings = {
    voices: { id: 'id-ID-Chirp3-HD-Leda', en: 'en-US-Chirp3-HD-Leda' },
    pace: 0.9,
    pronunciations: { id: { anoa: 'aˈno.a', maleo: 'maˈle.o' }, en: {} },
  };
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('adds only the pronunciations that the line needs', () => {
    expect(requestFor('Anoa makan apa?', 'id', settings)).toEqual({
      input: {
        text: 'Anoa makan apa?',
        customPronunciations: {
          pronunciations: [
            { phrase: 'anoa', phoneticEncoding: 'PHONETIC_ENCODING_IPA', pronunciation: 'aˈno.a' },
          ],
        },
      },
      voice: { languageCode: 'id-ID', name: 'id-ID-Chirp3-HD-Leda' },
      audioConfig: { audioEncoding: 'MP3', speakingRate: 0.9 },
    });
    expect(requestFor('Who is playing?', 'en', settings).input).toEqual({
      text: 'Who is playing?',
    });
  });

  it('gives the sound, or says what Google answered', async () => {
    const request = requestFor(who.caption, 'id', settings);
    const access = { token: 'token', project: 'project' };
    vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ audioContent: btoa('sound') })));
    expect((await speak(request, access)).toString()).toBe('sound');
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('no billing', { status: 403 })));
    await expect(speak(request, access)).rejects.toThrow('Google answered 403: no billing');
  });
});
