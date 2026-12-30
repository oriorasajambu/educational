import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { isGuest, type Explorer } from './explorers';
import type { Settings } from './settings';

/** Other games share this web address and its storage, so every name starts with this. */
export const DATABASE = 'ekspedisi-satwa';
/** The one entry in the store with the settings. */
const DEVICE = 'device';

interface Schema<Answer> extends DBSchema {
  settings: { key: string; value: Settings };
  explorers: { key: string; value: Explorer };
  answers: {
    key: string;
    value: { id: string; explorer: string; answer: Answer };
    indexes: { explorer: string };
  };
}
type Open<Answer> = IDBPDatabase<Schema<Answer>>;

/**
 * What this device remembers. Everything is kept in memory and written behind it, so the game plays
 * on when the browser refuses to save.
 */
export interface Storage<Answer> {
  /** Nothing until a grown-up has agreed. */
  settings: () => Settings | null;
  saveSettings: (settings: Settings) => void;
  explorers: () => readonly Explorer[];
  /** In no particular order: each answer carries its own time. */
  answersOf: (explorer: Explorer) => readonly Answer[];
  /** Adds an explorer, or changes the one with the same id. */
  saveExplorer: (explorer: Explorer) => void;
  addAnswer: (explorer: Explorer, answer: Answer) => void;
  removeExplorer: (explorer: Explorer) => void;
  /** Forgets everything, the agreement included. */
  removeAll: () => void;
  /** Asks the browser not to clear this game when it needs room. */
  keep: (explorer: Explorer) => void;
  /** False once something could not be written. The grown-ups page says so. */
  isSaving: () => boolean;
  /** Settles when everything so far has been written, or has failed. */
  written: () => Promise<void>;
}

/** Each step brings the saves of an older version to the next one. Never change an old step. */
const upgrade = <Answer>(db: Open<Answer>, from: number) => {
  if (from < 1) {
    db.createObjectStore('explorers', { keyPath: 'id' });
    db.createObjectStore('answers', { keyPath: 'id' }).createIndex('explorer', 'explorer');
  }
  if (from < 2) db.createObjectStore('settings');
};
const VERSION = 2;

export async function openStorage<Answer extends { id: string }>(): Promise<Storage<Answer>> {
  const explorers = new Map<string, Explorer>();
  const answers = new Map<string, Answer[]>();
  let settings: Settings | null = null;
  let db: Open<Answer> | null = null;
  let saving = true;
  let queue = Promise.resolve();

  try {
    db = await openDB<Schema<Answer>>(DATABASE, VERSION, { upgrade });
    settings = (await db.get('settings', DEVICE)) ?? null;
    for (const explorer of await db.getAll('explorers')) explorers.set(explorer.id, explorer);
    for (const { explorer, answer } of await db.getAll('answers')) remember(explorer, answer);
  } catch {
    saving = false;
  }

  function remember(explorer: string, answer: Answer) {
    answers.set(explorer, [...(answers.get(explorer) ?? []), answer]);
  }
  /** Writes one after the other, so an answer is never saved before its explorer. */
  function write(job: (open: Open<Answer>) => Promise<unknown>) {
    const open = db;
    if (!open) return;
    queue = queue.then(async () => {
      try {
        await job(open);
      } catch {
        saving = false;
      }
    });
  }

  return {
    settings: () => settings,
    explorers: () => [...explorers.values()],
    answersOf: ({ id }) => answers.get(id) ?? [],
    isSaving: () => saving,
    written: () => queue,

    saveSettings(changed) {
      settings = changed;
      write((open) => open.put('settings', changed, DEVICE));
    },

    saveExplorer(explorer) {
      if (isGuest(explorer)) return;
      explorers.set(explorer.id, explorer);
      write((open) => open.put('explorers', explorer));
    },

    addAnswer(explorer, answer) {
      remember(explorer.id, answer);
      if (isGuest(explorer)) return;
      write((open) => open.put('answers', { id: answer.id, explorer: explorer.id, answer }));
    },

    keep(explorer) {
      if (isGuest(explorer) || !('storage' in navigator)) return;
      // Whatever the browser answers, the game goes on.
      navigator.storage.persist().catch(() => false);
    },

    removeExplorer({ id }) {
      explorers.delete(id);
      answers.delete(id);
      write(async (open) => {
        const change = open.transaction(['explorers', 'answers'], 'readwrite');
        const saved = await change.objectStore('answers').index('explorer').getAllKeys(id);
        await Promise.all([
          change.objectStore('explorers').delete(id),
          ...saved.map((key) => change.objectStore('answers').delete(key)),
          change.done,
        ]);
      });
    },

    removeAll() {
      settings = null;
      explorers.clear();
      answers.clear();
      write(async (open) => {
        const stores = ['settings', 'explorers', 'answers'] as const;
        const change = open.transaction(stores, 'readwrite');
        await Promise.all([
          ...stores.map((store) => change.objectStore(store).clear()),
          change.done,
        ]);
      });
    },
  };
}
