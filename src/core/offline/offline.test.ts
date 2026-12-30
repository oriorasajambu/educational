import { afterEach, describe, expect, it, vi } from 'vitest';
import { saveVoice, takeNewVersion } from './client';
import { partOf } from './range';

describe('a part of a saved sound', () => {
  const whole = () => new Response('0123456789', { headers: { 'Content-Type': 'audio/mpeg' } });
  it.each([
    ['bytes=0-1', '01', 'bytes 0-1/10'],
    ['bytes=4-', '456789', 'bytes 4-9/10'],
    ['bytes=-3', '789', 'bytes 7-9/10'],
    ['bytes=8-99', '89', 'bytes 8-9/10'],
  ])('%s', async (range, text, header) => {
    const part = await partOf(whole(), range);
    expect(part.status).toBe(206);
    expect(part.headers.get('Content-Range')).toBe(header);
    expect(part.headers.get('Content-Type')).toBe('audio/mpeg');
    expect(await part.text()).toBe(text);
  });
  it('is refused beyond the end', async () => {
    expect((await partOf(whole(), 'bytes=10-')).status).toBe(416);
  });
  it('is the whole file when the question makes no sense', async () => {
    const part = await partOf(whole(), 'bytes=a-b');
    expect(part.status).toBe(200);
    expect(await part.text()).toBe('0123456789');
  });
});

const withWorker = (worker: object) => {
  vi.stubGlobal('navigator', { serviceWorker: worker });
};
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('a new version', () => {
  const container = (waiting: object | null) => {
    const events = new EventTarget();
    const update = vi.fn().mockRejectedValue(new TypeError('offline'));
    return Object.assign(events, {
      update,
      getRegistration: () => Promise.resolve({ waiting, update }),
    });
  };

  it('starts the page again once it has taken over', async () => {
    const waiting = { postMessage: vi.fn() };
    const worker = container(waiting);
    withWorker(worker);
    const reload = vi.fn();
    await takeNewVersion(reload);
    expect(waiting.postMessage).toHaveBeenCalledWith('take-over');
    expect(reload).not.toHaveBeenCalled();
    worker.dispatchEvent(new Event('controllerchange'));
    expect(reload).toHaveBeenCalledOnce();
  });

  it('is looked for when none is waiting, even without internet', async () => {
    const worker = container(null);
    withWorker(worker);
    const reload = vi.fn();
    await takeNewVersion(reload);
    expect(worker.update).toHaveBeenCalledOnce();
    // The first worker of all takes charge too, and must not restart the game.
    worker.dispatchEvent(new Event('controllerchange'));
    expect(reload).not.toHaveBeenCalled();
  });
});

it('saves the voices of a language, and forgets only recordings that are gone', async () => {
  const urls = new Set(['old', 'id/a', 'en/a'].map((url) => new URL(url, location.href).href));
  const cache = {
    keys: () => Promise.resolve([...urls].map((url) => ({ url }))),
    add: vi.fn((url: string) =>
      url === 'id/broken' ? Promise.reject(new TypeError('404')) : Promise.resolve(),
    ),
    delete: (url: string) => Promise.resolve(urls.delete(url)),
  };
  const open = vi.fn(() => Promise.resolve(cache));
  vi.stubGlobal('caches', { open });
  withWorker({ ready: Promise.resolve() });

  await saveVoice(['id/a', 'id/broken', 'id/b'], ['id/a', 'id/broken', 'id/b', 'en/a']);
  expect(open).toHaveBeenCalledWith('ekspedisi-satwa-voice');
  expect(cache.add.mock.calls.flat()).toEqual(['id/broken', 'id/b']);
  expect([...urls].map((url) => new URL(url).pathname)).toEqual(['/id/a', '/en/a']);
});
