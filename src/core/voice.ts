import type { Locale } from './locale';

/** A few silent samples. Playing them on the first tap lets a phone play sounds from then on. */
const SILENCE =
  'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';

export interface Voice {
  /**
   * Says some lines one after the other, and stops whatever was being said. The answer stops these
   * lines, and does nothing once something else is being said. Another language than that of the
   * game is for the names in the journal.
   */
  say: (lines: readonly string[], locale?: Locale) => () => void;
  stop: () => void;
  setMuted: (muted: boolean) => void;
}

/**
 * Plays recorded lines. A line without a recording, or one that fails to load, is skipped: the
 * caption is on the screen anyway. Nothing plays before `unlock`, which has to run in a tap.
 */
export function createVoice(
  recordingOf: (line: string, locale?: Locale) => string | undefined,
  audio: HTMLAudioElement = new Audio(),
): Voice & { unlock: () => void } {
  let current = new AbortController();
  let unlocked = false;
  let muted = false;

  const stop = () => {
    current.abort();
    audio.pause();
  };

  const playToEnd = (url: string, signal: AbortSignal) =>
    new Promise<void>((resolve) => {
      const done = () => {
        resolve();
      };
      audio.addEventListener('ended', done, { once: true, signal });
      audio.addEventListener('error', done, { once: true, signal });
      signal.addEventListener('abort', done, { once: true });
      audio.src = url;
      audio.play().catch(done);
    });

  const sayAll = async (
    lines: readonly string[],
    locale: Locale | undefined,
    signal: AbortSignal,
  ) => {
    for (const line of lines) {
      const url = recordingOf(line, locale);
      if (url) await playToEnd(url, signal);
      if (signal.aborted) return;
    }
  };

  return {
    stop,
    say(lines, locale) {
      stop();
      const mine = new AbortController();
      current = mine;
      if (unlocked && !muted) void sayAll(lines, locale, mine.signal);
      return () => {
        if (current === mine) stop();
      };
    },
    setMuted(next) {
      muted = next;
      if (muted) stop();
    },
    unlock() {
      if (unlocked) return;
      unlocked = true;
      audio.src = SILENCE;
      audio.play().catch(() => {
        // The phone refused. Lines that follow are skipped the same way, and captions remain.
      });
    },
  };
}
