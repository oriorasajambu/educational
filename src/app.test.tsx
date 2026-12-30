import 'fake-indexeddb/auto';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app';
import type { Explorer } from './core/explorers';
import { openStorage, type Storage } from './core/storage';
import type { Answer } from './games/satwa/engine/history';

let storage: Storage<Answer>;
beforeEach(async () => {
  // jsdom has no layout and no sound.
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue();
  storage = await openStorage<Answer>();
});
afterEach(async () => {
  cleanup();
  vi.unstubAllGlobals();
  for (const explorer of storage.explorers()) storage.removeExplorer(explorer);
  await storage.written();
});

const button = (name: string) => screen.findByRole('button', { name });
const press = async (name: string) => fireEvent.click(await button(name));
const wave: Explorer = { id: 'a', badge: 'wave', colour: 'blue', locale: 'en' };

describe('App', () => {
  it('shows everything in the chosen language, and changes all of it', async () => {
    const { rerender } = render(<App storage={storage} locale="id" />);
    expect(await button('Ulangi')).toBeDefined();
    expect(screen.getAllByText('Siapa yang bermain?').length).toBeGreaterThan(0);
    expect(document.documentElement.lang).toBe('id');

    rerender(<App storage={storage} locale="en" />);
    expect(await button('Say it again')).toBeDefined();
    expect(screen.queryAllByText('Siapa yang bermain?')).toEqual([]);
    expect(document.documentElement.lang).toBe('en');
  });

  it('keeps the words for a screen reader when captions are off', async () => {
    const { rerender } = render(<App storage={storage} locale="en" />);
    await press('Guest');
    expect(await screen.findAllByText('Let’s start an expedition!')).toHaveLength(2);

    rerender(<App storage={storage} locale="en" captions={false} />);
    const [words, ...others] = screen.getAllByText('Let’s start an expedition!');
    expect(others).toEqual([]);
    expect(words?.closest('[aria-live]')).not.toBeNull();
  });

  it('makes a new explorer, who is there again the next time', async () => {
    render(<App storage={storage} locale="id" />);
    await press('Baru');
    await press('Perahu');
    await press('hijau');
    await press('Pakai lencana ini');
    expect(await button('Ganti penjelajah')).toBeDefined();
    await storage.written();

    const [saved, ...others] = (await openStorage<Answer>()).explorers();
    expect(others).toEqual([]);
    expect(saved).toEqual({
      id: expect.any(String) as string,
      badge: 'boat',
      colour: 'green',
      locale: 'id',
    });

    await press('Ganti penjelajah');
    expect(await button('Perahu, hijau')).toBeDefined();
  });

  it('makes no explorer when a child goes back', async () => {
    render(<App storage={storage} locale="id" />);
    await press('Baru');
    await press('Kembali');
    expect(await button('Baru')).toBeDefined();
    expect(storage.explorers()).toEqual([]);
  });

  it('saves nothing of a guest', async () => {
    render(<App storage={storage} locale="id" />);
    await press('Tamu');
    await button('Ganti penjelajah');
    await storage.written();
    expect((await openStorage<Answer>()).explorers()).toEqual([]);
  });

  it('speaks the language of the explorer, and that of the device when nobody plays', async () => {
    storage.saveExplorer(wave);
    render(<App storage={storage} locale="id" />);
    await press('Ombak, biru');
    await press('Change explorer');
    expect(await button('Ombak, biru')).toBeDefined();
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('id');
    });
  });

  it('has room for six explorers', async () => {
    const colours = ['blue', 'red', 'green', 'orange', 'purple'] as const;
    for (const colour of colours) storage.saveExplorer({ ...wave, id: colour, colour });
    const { unmount } = render(<App storage={storage} locale="id" />);
    expect(await button('Baru')).toBeDefined();
    unmount();

    storage.saveExplorer({ ...wave, id: 'brown', colour: 'brown' });
    render(<App storage={storage} locale="id" />);
    expect(await button('Ombak, cokelat')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Baru' })).toBeNull();
    expect(await button('Tamu')).toBeDefined();
  });
});
