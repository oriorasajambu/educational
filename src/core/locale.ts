/** The languages of the game. Every line has to exist in each of them. */
export const LOCALES = ['id', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

/** The first language of the browser that the game speaks, or else Indonesian. */
export function guessLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    // Some browsers still call Indonesian "in".
    const code = language.toLowerCase().split('-')[0]?.replace(/^in$/, 'id');
    const found = LOCALES.find((locale) => locale === code);
    if (found) return found;
  }
  return 'id';
}
