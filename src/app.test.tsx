import 'fake-indexeddb/auto';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app';
import type { Explorer } from './core/explorers';
import type { Locale } from './core/locale';
import { PRIVACY_VERSION, type Settings } from './core/settings';
import { openStorage, type Storage } from './core/storage';
import type { Answer } from './games/satwa/engine/history';
import facts from './games/satwa/generated/facts.json';
import linesId from './games/satwa/generated/lines.id.json';

let storage: Storage<Answer>;
const agree = (locale: Locale, more: Partial<Settings> = {}) => {
  const agreed = { version: PRIVACY_VERSION, at: 1 };
  storage.saveSettings({ locale, sound: true, captions: true, agreed, ...more });
};
beforeEach(async () => {
  // jsdom has no layout and no sound.
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue();
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  storage = await openStorage<Answer>();
  agree('id');
});
afterEach(async () => {
  cleanup();
  vi.unstubAllGlobals();
  storage.removeAll();
  await storage.written();
});

const button = (name: string) => screen.findByRole('button', { name });
const press = async (name: string) => fireEvent.click(await button(name));
const wave: Explorer = { id: 'a', badge: 'wave', colour: 'blue', locale: 'en' };

const lines: Record<string, string> = linesId;
const said = () => document.querySelector('[aria-live]')?.textContent;
/** The animal on the screen, read from the question. */
const askedAnimal = () => {
  const found = facts.animals.find(({ id }) => said() === lines[`animal.${id}.ask`]);
  if (!found) throw new Error(`No animal is asked for: ${said() ?? ''}`);
  return found;
};
const nameOf = (place: string) => lines[`place.${place}.name`] ?? '';
const foodName = (food: string) => lines[`food.${food}.name`] ?? '';

describe('App', () => {
  it('keeps the words for a screen reader when captions are off', async () => {
    agree('en');
    const { unmount } = render(<App storage={storage} locale="en" />);
    await press('Guest');
    expect(await screen.findAllByText('Let’s start an expedition!')).toHaveLength(2);
    unmount();

    agree('en', { captions: false });
    render(<App storage={storage} locale="en" />);
    await press('Guest');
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

/** Saves the picks of an animal that was found and fed. */
const feed = (explorer: Explorer, animal: string) => {
  for (const phase of ['place', 'food'] as const)
    storage.addAnswer(explorer, {
      ...{ id: `${explorer.id}-${animal}-${phase}`, round: animal, animal, phase },
      ...{ choice: 'x', right: true, attempt: 1, at: 1 },
    });
};

describe('the journal', () => {
  const star: Explorer = { id: 'b', badge: 'star', colour: 'red', locale: 'id' };

  it('has a page for each animal that was fed, and only for the child who fed it', async () => {
    storage.saveExplorer(star);
    storage.saveExplorer({ ...wave, locale: 'id' });
    feed(star, 'harimau');
    render(<App storage={storage} locale="id" />);
    await press('Bintang, merah');
    await press('Buku penjelajah');
    expect(await button('Harimau Sumatra')).toBeDefined();
    expect(screen.getAllByRole('img', { name: 'Belum ditemukan' })).toHaveLength(
      facts.animals.length - 1,
    );

    await press('Ke kemah');
    await press('Ganti penjelajah');
    await press('Ombak, biru');
    await press('Buku penjelajah');
    expect(screen.queryByRole('button', { name: 'Harimau Sumatra' })).toBeNull();
    expect(screen.getAllByRole('img', { name: 'Belum ditemukan' })).toHaveLength(
      facts.animals.length,
    );
  });

  it('shows the name in both languages, each with its own button, and closes again', async () => {
    storage.saveExplorer(star);
    feed(star, 'harimau');
    render(<App storage={storage} locale="id" />);
    await press('Bintang, merah');
    await press('Buku penjelajah');
    await press('Harimau Sumatra');
    expect(await button('Dengar: Harimau Sumatra')).toBeDefined();
    expect(await button('Dengar: Sumatran tiger')).toBeDefined();
    expect(document.querySelector('text[lang="en"]')?.textContent).toBe('Sumatran tiger');
    expect(said()).toContain('Belang setiap harimau berbeda.');

    await press('Buku penjelajah');
    expect(said()).toBe('Buku penjelajahmu.');
  });
});

describe('an expedition', () => {
  const start = async (explorer: Explorer) => {
    storage.saveExplorer(explorer);
    render(<App storage={storage} locale="id" />);
    await press('Ombak, biru');
    await press('Mulai ekspedisi');
  };

  it('finds and feeds each animal, and saves every pick', async () => {
    const explorer: Explorer = { ...wave, locale: 'id' };
    await start(explorer);
    const asked: string[] = [];
    while (asked.length < facts.animals.length) {
      const { id, places, habitat, food, wrongFoods } = askedAnimal();
      asked.push(id);
      const wrong = facts.places.find(
        (place) =>
          !places.includes(place.id) &&
          screen.queryByRole('button', { name: nameOf(place.id) }) !== null,
      );
      if (!wrong) throw new Error('There is no wrong island');
      await press(nameOf(wrong.id));
      expect(said()).toBe(lines[`place.${wrong.id}.miss`]);
      expect((await button(nameOf(wrong.id))).getAttribute('aria-disabled')).toBe('true');
      await press(nameOf(wrong.id));

      await press(nameOf(places[0] ?? ''));
      expect(said()).toBe(lines[`animal.${id}.home`]);
      await press('Lanjut');

      expect(said()).toBe(
        [lines[`habitat.${habitat}.here`], lines[`animal.${id}.ask-food`]].join(' '),
      );
      const wrongFood = wrongFoods.find((one) =>
        screen.queryByRole('button', { name: foodName(one) }),
      );
      if (!wrongFood) throw new Error('There is no wrong food');
      await press(foodName(wrongFood));
      expect(said()).toBe(lines[`food.${wrongFood}.miss`]);
      await press(foodName(food));
      expect(said()).toBe(lines[`animal.${id}.eats`]);
      await press('Lanjut');

      expect(said()).toBe([lines[`animal.${id}.fun`], lines[`animal.${id}.rarity`]].join(' '));
      await press('Lanjut');
    }
    expect(said()).toBe(lines['phrase.end']);
    expect(asked.sort()).toEqual(facts.animals.map(({ id }) => id));

    await storage.written();
    const saved = (await openStorage<Answer>()).answersOf(explorer);
    expect(saved).toHaveLength(4 * facts.animals.length);
    expect(new Set(saved.map(({ round }) => round)).size).toBe(facts.animals.length);
    expect(saved.map(({ right, attempt }) => right === (attempt === 2))).not.toContain(false);
  });

  it('ends with the journal or another expedition', async () => {
    const explorer: Explorer = { ...wave, locale: 'id' };
    feed(explorer, 'harimau');
    await start(explorer);
    for (let screens = 0; said() !== lines['phrase.end']; screens++) {
      if (screens > 3 * facts.animals.length) throw new Error('It never ends');
      const right = facts.animals.flatMap(({ id, places, food }) =>
        said() === lines[`animal.${id}.ask`]
          ? places.map(nameOf)
          : said()?.endsWith(lines[`animal.${id}.ask-food`] ?? '?')
            ? [foodName(food)]
            : [],
      );
      if (right[0]) await press(right[0]);
      await press('Lanjut');
    }
    await press('Mulai ekspedisi');
    expect(askedAnimal()).toBeDefined();
  });

  it('can be left at any moment', async () => {
    await start({ ...wave, locale: 'id' });
    await press('Ke kemah');
    expect(await button('Mulai ekspedisi')).toBeDefined();
  });

  it('waits behind the request to turn the screen', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    vi.stubGlobal('innerWidth', 800);
    vi.stubGlobal('innerHeight', 360);
    await start({ ...wave, locale: 'id' });
    const question = said();

    vi.stubGlobal('innerWidth', 360);
    vi.stubGlobal('innerHeight', 800);
    fireEvent(window, new Event('resize'));
    expect(await screen.findByText('Putar layarnya, ya!', { selector: 'p' })).toBeDefined();
    expect(document.querySelector('svg')?.classList.contains('invisible')).toBe(true);

    vi.stubGlobal('innerWidth', 800);
    vi.stubGlobal('innerHeight', 360);
    fireEvent(window, new Event('resize'));
    await waitFor(() => {
      expect(screen.queryByText('Putar layarnya, ya!', { selector: 'p' })).toBeNull();
    });
    expect(said()).toBe(question);
  });
});

describe('the pages for grown-ups', () => {
  /** Reads the sum and types an answer that is off by this much. */
  const answer = async (off = 0) => {
    const [, a, b] = /(\d+) × (\d+)/.exec(screen.getByText(/×/).textContent) ?? [];
    for (const digit of String(Number(a) * Number(b) + off)) await press(digit);
    await press('Buka');
  };
  const open = async (explorer: Explorer) => {
    storage.saveExplorer(explorer);
    render(<App storage={storage} locale="id" />);
    await press('Ombak, biru');
    await press('Orang dewasa');
  };

  it('ask a grown-up to agree before the first game, in either language', async () => {
    storage.removeAll();
    const { unmount } = render(<App storage={storage} locale="id" />);
    expect(await button('Saya orang dewasa dan saya setuju')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Tamu' })).toBeNull();
    await press('English');
    await press('I’m a grown-up and I agree');
    expect(await button('Guest')).toBeDefined();
    expect(document.documentElement.lang).toBe('en');
    await storage.written();
    unmount();

    const again = await openStorage<Answer>();
    expect(again.settings()).toMatchObject({ locale: 'en', agreed: { version: PRIVACY_VERSION } });
    render(<App storage={again} locale="id" />);
    expect(await button('Guest')).toBeDefined();
  });

  it('ask again when the text has changed', async () => {
    agree('id', { agreed: { version: PRIVACY_VERSION - 1, at: 1 } });
    render(<App storage={storage} locale="id" />);
    expect(await button('Saya orang dewasa dan saya setuju')).toBeDefined();
  });

  it('open only after the right sum', async () => {
    await open({ ...wave, locale: 'id' });
    expect(screen.getByRole('heading', { name: 'Panggil orang dewasa, ya!' })).toBeDefined();
    await answer(1);
    expect(screen.getByText('Belum tepat. Coba lagi.').getAttribute('role')).toBe('status');
    await answer();
    expect(screen.getByRole('heading', { name: 'Halaman orang dewasa' })).toBeDefined();
  });

  it('can be answered with a keyboard', async () => {
    await open({ ...wave, locale: 'id' });
    const [, a, b] = /(\d+) × (\d+)/.exec(screen.getByText(/×/).textContent) ?? [];
    const keys = ['7', 'Backspace', ...Array.from(String(Number(a) * Number(b))), 'Enter'];
    for (const key of keys) fireEvent.keyDown(document.body, { key });
    expect(await screen.findByRole('heading', { name: 'Halaman orang dewasa' })).toBeDefined();
  });

  it('change the language of the child, and keep it', async () => {
    const explorer: Explorer = { ...wave, locale: 'id' };
    await open(explorer);
    await answer();
    await press('English');
    fireEvent.click(await screen.findByRole('switch', { name: 'Words on screen' }));
    await press('Back to camp');
    expect(await screen.findAllByText('Let’s start an expedition!')).toHaveLength(1);
    await storage.written();

    const again = await openStorage<Answer>();
    expect(again.explorers()).toEqual([wave]);
    expect(again.settings()).toMatchObject({ locale: 'en', captions: false });
  });

  it('delete an explorer, but only after asking once more', async () => {
    const explorer: Explorer = { ...wave, locale: 'id' };
    feed(explorer, 'harimau');
    await open(explorer);
    await answer();
    await press('Hapus penjelajah ini');
    await press('Batal');
    expect(storage.explorers()).toHaveLength(1);
    await press('Hapus penjelajah ini');
    await press('Ya, hapus');
    expect(await button('Tamu')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Ombak, biru' })).toBeNull();
    expect(storage.answersOf(explorer)).toEqual([]);
  });

  it('delete everything, and start over with the agreement', async () => {
    await open({ ...wave, locale: 'id' });
    await answer();
    await press('Hapus semua data');
    await press('Ya, hapus');
    expect(await button('Saya orang dewasa dan saya setuju')).toBeDefined();
    await storage.written();
    const again = await openStorage<Answer>();
    expect(again.settings()).toBeNull();
    expect(again.explorers()).toEqual([]);
  });

  it('say so when nothing can be saved', async () => {
    storage = { ...storage, isSaving: () => false };
    await open({ ...wave, locale: 'id' });
    await answer();
    expect(screen.getByText(/Kemajuan tidak tersimpan/)).toBeDefined();
  });

  it('show the sources of each animal', async () => {
    await open({ ...wave, locale: 'id' });
    await answer();
    await screen.findByText(/Pulau Borneo/);
    const links = screen.getAllByRole('link', { hidden: true });
    for (const link of links) expect(link.getAttribute('href')).toMatch(/^https:/);
    expect(links.length).toBeGreaterThan(2 * facts.animals.length);
    expect(screen.getByText('Panthera tigris sumatrae')).toBeDefined();
  });

  it('work on a screen that is held upright', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    await open({ ...wave, locale: 'id' });
    vi.stubGlobal('innerWidth', 360);
    vi.stubGlobal('innerHeight', 800);
    fireEvent(window, new Event('resize'));
    await answer();
    expect(screen.queryByText('Putar layarnya, ya!')).toBeNull();
    await press('Ke kemah');
    expect(await screen.findAllByText('Putar layarnya, ya!')).toBeDefined();
  });
});
