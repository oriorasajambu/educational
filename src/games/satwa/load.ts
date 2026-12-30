import type { Locale } from '../../core/locale';
import type { Lines } from './content';
import recordings from './generated/recordings.json';

/** Loads the words of one language. The other one is fetched when someone asks for it. */
const files: Record<Locale, () => Promise<{ default: Lines }>> = {
  id: () => import('./generated/lines.id.json'),
  en: () => import('./generated/lines.en.json'),
};
export const loadLines = async (locale: Locale): Promise<Lines> => (await files[locale]()).default;

/** The sound file of a line, if it has been recorded. */
export function recordingOf(locale: Locale, line: string): string | undefined {
  const recorded: readonly string[] = recordings[locale];
  return recorded.includes(line)
    ? `${import.meta.env.BASE_URL}voice/${locale}/${line}.mp3`
    : undefined;
}
