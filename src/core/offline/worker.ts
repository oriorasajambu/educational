/**
 * The service worker: it saves the game on the device and answers from there, so everything after
 * the first visit works without internet. The build fills in the list of files.
 */
import { FILES_CACHE, TAKE_OVER, VOICE_CACHE } from './names';
import { partOf } from './range';

declare const self: ServiceWorkerGlobalScope;
/** Every file of this version, with a fingerprint that changes when the file does. */
declare const __FILES__: Record<string, string>;

const files = __FILES__;
const START = 'index.html';
const scope = self.registration.scope;

/** A file is saved under its fingerprint, so two versions never mix and what stays the same stays. */
const keyOf = (file: string) => `${scope}${file}?v=${files[file] ?? ''}`;

async function save() {
  const cache = await caches.open(FILES_CACHE);
  await Promise.all(
    Object.keys(files).map(async (file) => {
      if (await cache.match(keyOf(file))) return;
      const fresh = await fetch(`${scope}${file}`, { cache: 'no-cache' });
      if (!fresh.ok) throw new Error(`${file}: ${String(fresh.status)}`);
      await cache.put(keyOf(file), fresh);
    }),
  );
}

async function forgetOldFiles() {
  const cache = await caches.open(FILES_CACHE);
  const wanted = new Set(Object.keys(files).map(keyOf));
  const old = (await cache.keys()).filter(({ url }) => !wanted.has(url));
  await Promise.all(old.map((request) => cache.delete(request)));
}

async function answerFile(file: string, request: Request) {
  const cache = await caches.open(FILES_CACHE);
  return (await cache.match(keyOf(file))) ?? fetch(request);
}

async function answerVoice(request: Request) {
  const cache = await caches.open(VOICE_CACHE);
  let whole = await cache.match(request.url);
  if (!whole) {
    whole = await fetch(request.url);
    if (!whole.ok) return whole;
    await cache.put(request.url, whole.clone());
  }
  const range = request.headers.get('range');
  return range ? partOf(whole, range) : whole;
}

self.addEventListener('install', (event) => {
  event.waitUntil(save());
});
self.addEventListener('activate', (event) => {
  event.waitUntil(forgetOldFiles().then(() => self.clients.claim()));
});
self.addEventListener('message', ({ data }) => {
  if (data === TAKE_OVER) void self.skipWaiting();
});
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const file = new URL(request.url).pathname.slice(new URL(scope).pathname.length);
  if (request.mode === 'navigate') event.respondWith(answerFile(START, request));
  else if (file.startsWith('voice/')) event.respondWith(answerVoice(request));
  else if (file in files) event.respondWith(answerFile(file, request));
});
