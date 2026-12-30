import type { Locale } from '../../core/locale';
import type { About, Animal, Lines } from './content';
import facts from './generated/facts.json';
import pictures from './generated/pictures.json';
import recordings from './generated/recordings.json';

/** Loads the words of one language. The other one is fetched when someone asks for it. */
const files: Record<Locale, () => Promise<{ default: Lines }>> = {
  id: () => import('./generated/lines.id.json'),
  en: () => import('./generated/lines.en.json'),
};
export const loadLines = async (locale: Locale): Promise<Lines> => (await files[locale]()).default;

/** The sound file of a line, if it has been recorded. */
export function recordingOf(locale: Locale, line: string): string | undefined {
  const recorded: Record<string, string> = recordings[locale];
  const fingerprint = recorded[line];
  return fingerprint === undefined
    ? undefined
    : `${import.meta.env.BASE_URL}voice/${locale}/${line}.mp3?v=${fingerprint}`;
}
export const recordingsIn = (locale: Locale): string[] =>
  Object.keys(recordings[locale]).flatMap((line) => recordingOf(locale, line) ?? []);

export function animalOf(id: string): Animal {
  const animal = facts.animals.find((one) => one.id === id);
  if (!animal) throw new Error(`There is no ${id} in the game`);
  return animal;
}

export const loadAbout = async (): Promise<About> =>
  (await import('./generated/about.json')).default;

/** The address of a picture. The build makes sure that each one exists. */
export function pictureOf(kind: keyof typeof pictures, id: string): string {
  const files: Record<string, string> = pictures[kind];
  return `${import.meta.env.BASE_URL}art/${kind}/${files[id] ?? ''}`;
}
