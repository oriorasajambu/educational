import 'fake-indexeddb/auto';
import { deleteDB, openDB } from 'idb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { freeLook, guest, type Explorer } from './explorers';
import { DATABASE, openStorage } from './storage';

interface Answer {
  id: string;
  right: boolean;
}
const wave: Explorer = { id: 'a', badge: 'wave', colour: 'blue', locale: 'id' };
const star: Explorer = { id: 'b', badge: 'star', colour: 'red', locale: 'en' };

describe('what the device remembers', () => {
  let opened: IDBDatabase[] = [];
  beforeEach(() => {
    const open = indexedDB.open.bind(indexedDB);
    vi.spyOn(indexedDB, 'open').mockImplementation((...args) => {
      const request = open(...args);
      request.addEventListener('success', () => opened.push(request.result));
      return request;
    });
  });
  afterEach(async () => {
    for (const db of opened) db.close();
    opened = [];
    vi.restoreAllMocks();
    await deleteDB(DATABASE);
  });

  it('is there again after the browser was closed', async () => {
    const before = await openStorage<Answer>();
    before.saveExplorer(wave);
    before.saveExplorer(star);
    before.addAnswer(wave, { id: '1', right: false });
    before.addAnswer(wave, { id: '2', right: true });
    await before.written();

    const after = await openStorage<Answer>();
    expect(after.explorers()).toEqual([wave, star]);
    expect(after.answersOf(wave)).toEqual([
      { id: '1', right: false },
      { id: '2', right: true },
    ]);
    expect(after.answersOf(star)).toEqual([]);
    expect(after.isSaving()).toBe(true);
  });

  it('holds nothing of a guest once the game is closed', async () => {
    const before = await openStorage<Answer>();
    before.saveExplorer(guest('id'));
    before.addAnswer(guest('id'), { id: '1', right: true });
    expect(before.answersOf(guest('id'))).toHaveLength(1);
    await before.written();

    const after = await openStorage<Answer>();
    expect(after.explorers()).toEqual([]);
    expect(after.answersOf(guest('id'))).toEqual([]);
  });

  it('forgets one explorer completely, and leaves the others alone', async () => {
    const before = await openStorage<Answer>();
    before.saveExplorer(wave);
    before.saveExplorer(star);
    before.addAnswer(wave, { id: '1', right: true });
    before.addAnswer(star, { id: '2', right: true });
    before.removeExplorer(wave);
    expect(before.explorers()).toEqual([star]);
    await before.written();

    const after = await openStorage<Answer>();
    expect(after.explorers()).toEqual([star]);
    expect(after.answersOf(wave)).toEqual([]);
    expect(after.answersOf(star)).toHaveLength(1);
  });

  it('opens the saves of version 1', async () => {
    const old = await openDB(DATABASE, 1, {
      upgrade(db) {
        db.createObjectStore('explorers', { keyPath: 'id' });
        db.createObjectStore('answers', { keyPath: 'id' }).createIndex('explorer', 'explorer');
      },
    });
    await old.put('explorers', wave);
    await old.put('answers', { id: '1', explorer: 'a', answer: { id: '1', right: true } });
    old.close();

    const storage = await openStorage<Answer>();
    expect(storage.explorers()).toEqual([wave]);
    expect(storage.answersOf(wave)).toHaveLength(1);
    expect(storage.settings()).toBeNull();
    expect(storage.isSaving()).toBe(true);
  });

  it('forgets everything when asked', async () => {
    const before = await openStorage<Answer>();
    const agreed = { version: 1, at: 1 };
    before.saveSettings({ locale: 'en', sound: false, captions: true, agreed });
    before.saveExplorer(wave);
    before.addAnswer(wave, { id: '1', right: true });
    before.removeAll();
    await before.written();

    const after = await openStorage<Answer>();
    expect(after.settings()).toBeNull();
    expect(after.explorers()).toEqual([]);
    expect(after.answersOf(wave)).toEqual([]);
  });

  it('plays on without saving when the browser refuses to open it', async () => {
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    const storage = await openStorage<Answer>();
    storage.saveExplorer(wave);
    storage.addAnswer(wave, { id: '1', right: true });
    expect(storage.isSaving()).toBe(false);
    expect(storage.explorers()).toEqual([wave]);
    expect(storage.answersOf(wave)).toHaveLength(1);
  });

  it('plays on when the storage is full', async () => {
    const storage = await openStorage<Answer>();
    storage.saveExplorer(wave);
    await storage.written();
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    storage.addAnswer(wave, { id: '1', right: true });
    await storage.written();
    expect(storage.isSaving()).toBe(false);
    expect(storage.answersOf(wave)).toHaveLength(1);
  });
});

describe('a new badge', () => {
  it('keeps the wanted look when it is free', () => {
    expect(freeLook([star], { badge: 'star', colour: 'blue' })).toEqual({
      badge: 'star',
      colour: 'blue',
    });
  });
  it('changes colour when a sibling already has it', () => {
    expect(freeLook([wave], { badge: 'wave', colour: 'blue' })).toEqual({
      badge: 'wave',
      colour: 'red',
    });
  });
});
