import { expect, type Page } from '@playwright/test';
import en from '../src/games/satwa/generated/lines.en.json' with { type: 'json' };
import id from '../src/games/satwa/generated/lines.id.json' with { type: 'json' };

/** Finds a line of the content in the language that a test plays in. */
export function wordsIn(locale: string | undefined) {
  const lines: Record<string, string> = locale === 'id-ID' ? id : en;
  return (line: string) => lines[line] ?? '';
}

export const press = (page: Page, name: string) => page.getByRole('button', { name }).click();

/** Opens the game and agrees, as a grown-up does before the first game. */
export async function enter(page: Page, locale: string | undefined) {
  const words = wordsIn(locale);
  await page.goto('./');
  await press(page, words('grown-ups.agree'));
  await expect(page.getByRole('button', { name: words('label.guest') })).toBeVisible();
  return words;
}
