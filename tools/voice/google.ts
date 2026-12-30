import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { z } from 'zod';
import type { Locale } from '../../src/core/locale.ts';

const run = promisify(execFile);

export const settingsFile = z.strictObject({
  voices: z.strictObject({ id: z.string(), en: z.string() }),
  /** 1 is the voice's own pace. Children listen better to a slightly slower one. */
  pace: z.number().min(0.25).max(4),
  /** How to say a word the voice gets wrong, in the international phonetic alphabet. */
  pronunciations: z.strictObject({
    id: z.record(z.string(), z.string()),
    en: z.record(z.string(), z.string()),
  }),
});
export type VoiceSettings = z.output<typeof settingsFile>;

export interface Access {
  token: string;
  project: string;
}

/** Borrows the sign-in of the Google Cloud command line, so there is no key to keep or to leak. */
export async function signedIn(): Promise<Access> {
  const ask = async (...words: string[]) => {
    // On Windows gcloud is a script, which only starts through a shell. The words are fixed.
    const windows = process.platform === 'win32';
    const { stdout } = await run('gcloud', words, { shell: windows });
    return stdout.trim();
  };
  try {
    const [token, project] = await Promise.all([
      ask('auth', 'print-access-token'),
      ask('config', 'get-value', 'project'),
    ]);
    if (token && project && project !== '(unset)') return { token, project };
  } catch {
    // The same advice helps when gcloud is missing and when nobody is signed in.
  }
  throw new Error(
    'Install the Google Cloud command line, then run `gcloud auth login` and `gcloud config set project YOUR-PROJECT`.',
  );
}

export function requestFor(caption: string, locale: Locale, settings: VoiceSettings) {
  const name = settings.voices[locale];
  const said = caption.toLowerCase();
  const pronunciations = Object.entries(settings.pronunciations[locale])
    .filter(([phrase]) => said.includes(phrase.toLowerCase()))
    .map(([phrase, pronunciation]) => ({
      phrase,
      phoneticEncoding: 'PHONETIC_ENCODING_IPA',
      pronunciation,
    }));
  return {
    input: {
      text: caption,
      ...(pronunciations.length > 0 && { customPronunciations: { pronunciations } }),
    },
    voice: { languageCode: name.split('-').slice(0, 2).join('-'), name },
    audioConfig: { audioEncoding: 'MP3', speakingRate: settings.pace },
  };
}

const answer = z.object({ audioContent: z.base64().min(1) });

/** Asks Google to say a line, and gives the MP3. */
export async function speak(
  request: ReturnType<typeof requestFor>,
  { token, project }: Access,
): Promise<Buffer> {
  const response = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      'x-goog-user-project': project,
    },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok)
    throw new Error(`Google answered ${String(response.status)}: ${await response.text()}`);
  return Buffer.from(answer.parse(await response.json()).audioContent, 'base64');
}
