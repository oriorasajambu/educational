import { TAKE_OVER, VOICE_CACHE } from './names';

/** Saves the game on the device. Without it, or before it is ready, everything comes online. */
export function startOffline(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker
    .register(`${import.meta.env.BASE_URL}worker.js`, { updateViaCache: 'none' })
    .catch(() => {
      // A private window may refuse. The game then needs internet, as any site does.
    });
}

/**
 * Lets a new version take over, if one is waiting, and looks for the next one. Call this only when
 * nobody is playing: the page starts again.
 */
export async function takeNewVersion(
  reload = () => {
    location.reload();
  },
): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return;
  if (!registration.waiting) {
    // Offline there is nothing to find, and that is fine.
    await registration.update().catch(() => undefined);
    return;
  }
  navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true });
  registration.waiting.postMessage(TAKE_OVER);
}

/**
 * Saves the voice of one language, and forgets recordings that no language uses any more. Voices of
 * the other language are saved one by one, when somebody plays them.
 */
export async function saveVoice(
  recordings: readonly string[],
  every: readonly string[],
): Promise<void> {
  if (!('serviceWorker' in navigator) || recordings.length === 0) return;
  await navigator.serviceWorker.ready;
  const cache = await caches.open(VOICE_CACHE);
  const full = (url: string) => new URL(url, location.href).href;
  const known = new Set(every.map(full));
  const saved = (await cache.keys()).map(({ url }) => url);
  await Promise.all(saved.filter((url) => !known.has(url)).map((url) => cache.delete(url)));
  for (const url of recordings) {
    if (saved.includes(full(url))) continue;
    // One at a time, so the pictures and the line of this moment come first.
    await cache.add(url).catch(() => undefined);
  }
}
