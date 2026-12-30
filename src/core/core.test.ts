// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { fitWords, measureWords } from './drawing/words';
import { guessLocale } from './locale';
import { stageFor } from './stage';

describe('the first language', () => {
  it('is the first one of the browser that the game speaks', () => {
    expect(guessLocale(['fr-FR', 'en-GB', 'id-ID'])).toBe('en');
    expect(guessLocale(['ID'])).toBe('id');
    expect(guessLocale(['in-ID', 'en'])).toBe('id');
  });
  it('is Indonesian when the browser gives no hint', () => {
    expect(guessLocale([])).toBe('id');
    expect(guessLocale(['ms-MY'])).toBe('id');
  });
});

describe('the layout', () => {
  it.each([
    ['a cheap Android phone', 800, 360, true, 'phone', 800],
    ['an iPhone', 844, 390, true, 'phone', 779],
    ['a phone with its address bar', 740, 280, true, 'phone', 860],
    ['an iPad', 1180, 820, true, 'tablet', 1280],
    ['a laptop', 1920, 1080, false, 'tablet', 1280],
    ['a classroom panel', 1920, 1080, true, 'panel', 1920],
  ])('fits %s', (_, width, height, touch, kind, w) => {
    expect(stageFor(width, height, touch)).toMatchObject({ kind, w });
  });
});

describe('words in a box', () => {
  const long = 'Betul! Harimau Sumatra tinggal di Sumatra.';

  it('keep their size when they fit', () => {
    expect(fitWords('Sumatra', 200, 40, 20)).toEqual({ rows: ['Sumatra'], size: 20 });
  });
  it('wrap and shrink until every row fits, without losing a word', () => {
    for (const width of [300, 600, 1200])
      for (const height of [60, 120, 240]) {
        const { rows, size } = fitWords(long, width, height, 40);
        expect(rows.join(' ')).toBe(long);
        for (const row of rows) expect(measureWords(row, size)).toBeLessThanOrEqual(width);
        expect(rows.length * size).toBeLessThanOrEqual(height);
      }
  });
  it('can be one word on every row', () => {
    expect(fitWords('Nusa Tenggara', 78, 40, 15).rows).toEqual(['Nusa', 'Tenggara']);
  });
  it('leave no single word on the last row', () => {
    const { rows } = fitWords('Betul! Bekantan makan daun muda.', 560, 200, 40);
    expect(rows).toHaveLength(2);
    expect(rows[1]?.split(' ').length).toBeGreaterThan(1);
  });
});
