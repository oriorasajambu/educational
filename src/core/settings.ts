import type { Locale } from './locale';

/** What holds for this device, whoever plays. */
export interface Settings {
  locale: Locale;
  sound: boolean;
  captions: boolean;
  /** Which text a grown-up agreed to, and when, in milliseconds since 1970. */
  agreed: { version: number; at: number };
}

/** Goes up when the privacy text changes, so a grown-up reads and agrees to the new one. */
export const PRIVACY_VERSION = 1;

/** The privacy text, as lines of the content. */
export const PRIVACY_LINES = [
  'grown-ups.privacy-device',
  'grown-ups.privacy-ads',
  'grown-ups.privacy-steps',
  'grown-ups.privacy-host',
] as const;

export const hasAgreed = ({ agreed }: Settings) => agreed.version === PRIVACY_VERSION;

export const NOT_AGREED: Settings['agreed'] = { version: 0, at: 0 };
