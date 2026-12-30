import { cleanup, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app';

beforeEach(() => {
  // jsdom has no layout and no sound.
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('shows everything in the chosen language, and changes all of it', async () => {
    const { rerender } = render(<App locale="id" />);
    expect(await screen.findByRole('button', { name: 'Ulangi' })).toBeDefined();
    expect(screen.getAllByText('Ayo, mulai ekspedisi!').length).toBeGreaterThan(0);
    expect(document.documentElement.lang).toBe('id');

    rerender(<App locale="en" />);
    expect(await screen.findByRole('button', { name: 'Say it again' })).toBeDefined();
    expect(screen.queryAllByText('Ayo, mulai ekspedisi!')).toEqual([]);
    expect(document.documentElement.lang).toBe('en');
  });

  it('keeps the words for a screen reader when captions are off', async () => {
    const { rerender } = render(<App locale="en" />);
    expect(await screen.findAllByText('Let’s start an expedition!')).toHaveLength(2);

    rerender(<App locale="en" captions={false} />);
    const [words, ...others] = screen.getAllByText('Let’s start an expedition!');
    expect(others).toEqual([]);
    expect(words?.closest('[aria-live]')).not.toBeNull();
  });
});
