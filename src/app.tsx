import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Explorer } from './core/explorers';
import type { Locale } from './core/locale';
import { SpeechProvider } from './core/speech';
import { Stage, useUpright } from './core/stage';
import type { Storage } from './core/storage';
import { TurnTheScreen } from './core/turn';
import { createVoice } from './core/voice';
import type { Lines } from './games/satwa/content';
import type { Answer } from './games/satwa/engine/history';
import { Game } from './games/satwa/game';
import { loadLines, recordingOf } from './games/satwa/load';

interface Props {
  storage: Storage<Answer>;
  /** The language of the device. An explorer who plays brings their own. */
  locale: Locale;
  sound?: boolean;
  captions?: boolean;
}

export function App({ storage, locale: ofDevice, sound = true, captions = true }: Props) {
  const [explorer, setExplorer] = useState<Explorer | null>(null);
  const locale = explorer?.locale ?? ofDevice;
  const lines = useLines(locale);
  const upright = useUpright();
  const voice = useMemo(
    () => createVoice((line, spoken = locale) => recordingOf(spoken, line)),
    [locale],
  );

  useEffect(() => {
    voice.setMuted(!sound);
  }, [voice, sound]);
  useEffect(() => {
    // Browsers only allow sound that begins with a tap or a key.
    const options = { capture: true };
    addEventListener('pointerup', voice.unlock, options);
    addEventListener('keydown', voice.unlock, options);
    return () => {
      removeEventListener('pointerup', voice.unlock, options);
      removeEventListener('keydown', voice.unlock, options);
      voice.stop();
    };
  }, [voice]);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  if (!lines) return null;
  const speech = { locale, lines, voice, captions };
  return (
    <main>
      <h1 class="sr-only">Ekspedisi Satwa Nusantara</h1>
      {/* A game that is going on waits behind the request to turn the screen. */}
      <SpeechProvider {...speech} hushed={upright}>
        <Stage hidden={upright}>
          <Game storage={storage} locale={ofDevice} explorer={explorer} onPlay={setExplorer} />
        </Stage>
      </SpeechProvider>
      {upright && (
        <SpeechProvider {...speech}>
          <TurnTheScreen />
        </SpeechProvider>
      )}
    </main>
  );
}

/** The words of a language, or the previous ones until they have loaded. */
function useLines(locale: Locale): Lines | null {
  const [lines, setLines] = useState<Lines | null>(null);
  useEffect(() => {
    let wanted = true;
    void loadLines(locale).then((loaded) => {
      if (wanted) setLines(loaded);
    });
    return () => {
      wanted = false;
    };
  }, [locale]);
  return lines;
}
