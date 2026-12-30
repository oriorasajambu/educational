// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { stageFor, type Stage } from '../../../core/stage';
import facts from '../generated/facts.json';
import { centreOf, coastAbroadOf, coastOf, mapLayout, nearestPlace, outlineOf } from './geography';

const PLACES = facts.places.map(({ id }) => id);
const STAGES: [string, Stage][] = [
  ['the smallest phone', stageFor(568, 320, true)],
  ['a long phone', stageFor(915, 412, true)],
  ['an iPad', stageFor(1180, 820, true)],
  ['a wide tablet', stageFor(1280, 720, true)],
  ['a panel', stageFor(1920, 1080, true)],
];

describe.each(STAGES)('the map on %s', (_, stage) => {
  const { kind, w, h } = stage;
  const layout = mapLayout(stage);

  it('draws every place, inside the screen', () => {
    for (const place of PLACES) {
      expect(coastOf(layout, place), place).toMatch(/^M/);
      const [x, y] = centreOf(layout, kind, place);
      expect(x, place).toBeGreaterThan(layout.hit);
      expect(x, place).toBeLessThan(w - layout.hit);
      expect(y, place).toBeGreaterThan(layout.hit);
      expect(y, place).toBeLessThan(h - layout.hit);
    }
    expect(layout.boat.y + layout.boat.size).toBeLessThan(h);
  });

  it('finds the nearest place in play', () => {
    for (const place of PLACES) {
      const [x, y] = centreOf(layout, kind, place);
      expect(nearestPlace(layout, kind, PLACES, [x + 3, y - 3])).toBe(place);
    }
    // A tap on Java goes to Bali when only Bali and Papua are in play.
    expect(nearestPlace(layout, kind, ['bali', 'papua'], centreOf(layout, kind, 'jawa'))).toBe(
      'bali',
    );
  });

  it('keeps the parts abroad inside their own island', () => {
    const box = (path: string) => {
      const numbers = [...path.matchAll(/-?[\d.]+/g)].map(Number);
      const xs = numbers.filter((_, i) => i % 2 === 0);
      const ys = numbers.filter((_, i) => i % 2 === 1);
      return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] as const;
    };
    for (const place of ['kalimantan', 'papua']) {
      const [left, right, top, bottom] = box(coastOf(layout, place));
      const [l, r, t, b] = box(coastAbroadOf(layout, place));
      const room = layout.scale;
      expect(l, place).toBeGreaterThan(left - room);
      expect(r, place).toBeLessThan(right + room);
      expect(t, place).toBeGreaterThan(top - room);
      expect(b, place).toBeLessThan(bottom + room);
    }
    for (const place of ['sumatra', 'sulawesi']) expect(coastAbroadOf(layout, place)).toBe('');
  });

  it('finds nothing where the boat waits', () => {
    const { x, y, size } = layout.boat;
    expect(nearestPlace(layout, kind, PLACES, [x + size / 2, y + size / 2])).toBeUndefined();
  });

  it('keeps the bubbles apart', () => {
    const bubbles = facts.places.filter(({ bubble }) => bubble).map(({ id }) => id);
    for (const a of bubbles)
      for (const b of bubbles) {
        if (a === b) continue;
        const [ax, ay] = centreOf(layout, kind, a);
        const [bx, by] = centreOf(layout, kind, b);
        expect(Math.hypot(ax - bx, ay - by), `${a} and ${b}`).toBeGreaterThan(2 * layout.bubble);
      }
  });
});

it('refuses a place that is not on the map', () => {
  const stage = stageFor(800, 360, true);
  expect(() => centreOf(mapLayout(stage), 'phone', 'atlantis')).toThrow('no atlantis');
});

it('draws an outline of the wanted size around the middle', () => {
  const numbers = [...outlineOf('bali', 100).matchAll(/-?[\d.]+/g)].map(Number);
  expect(Math.max(...numbers)).toBeGreaterThan(40);
  expect(Math.max(...numbers.map(Math.abs))).toBeLessThanOrEqual(50);
});
