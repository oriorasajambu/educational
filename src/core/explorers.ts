import type { Locale } from './locale';

export const BADGES = [
  'leaf',
  'wave',
  'mountain',
  'sun',
  'shell',
  'feather',
  'star',
  'boat',
] as const;
export type Badge = (typeof BADGES)[number];

/** White on each of these keeps a contrast of at least 4.5 to 1. */
export const BADGE_COLOURS = {
  blue: '#0f7a94',
  red: '#a83263',
  green: '#26734d',
  orange: '#b4491f',
  purple: '#5b4a9e',
  brown: '#8a5a3c',
} as const;
export type BadgeColour = keyof typeof BADGE_COLOURS;
export const COLOURS = Object.keys(BADGE_COLOURS) as BadgeColour[];

/** A child who plays on this device. There is no name, age or photo, on purpose. */
export interface Explorer {
  id: string;
  badge: Badge;
  colour: BadgeColour;
  locale: Locale;
}

export const MOST_EXPLORERS = 6;

/** Plays without leaving a trace. Nothing with this id is ever saved. */
export const guest = (locale: Locale): Explorer => ({
  id: 'guest',
  badge: 'sun',
  colour: 'brown',
  locale,
});
export const isGuest = ({ id }: Explorer) => id === 'guest';

type Look = Pick<Explorer, 'badge' | 'colour'>;

/** The wanted look, in another colour when a sibling already has exactly this one. */
export function freeLook(explorers: readonly Explorer[], wanted: Look): Look {
  const taken = (colour: BadgeColour) =>
    explorers.some((other) => other.badge === wanted.badge && other.colour === colour);
  if (!taken(wanted.colour)) return wanted;
  return { ...wanted, colour: COLOURS.find((colour) => !taken(colour)) ?? wanted.colour };
}
