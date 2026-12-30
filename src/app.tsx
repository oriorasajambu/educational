import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Explorer } from './core/explorers';
import { FirstStart } from './core/grown-ups/first-start';
import { Gate } from './core/grown-ups/gate';
import { LOCALES, type Locale } from './core/locale';
import { saveVoice } from './core/offline/client';
import { hasAgreed, NOT_AGREED, PRIVACY_VERSION, type Settings } from './core/settings';
import { SpeechProvider } from './core/speech';
import { Stage, useUpright } from './core/stage';
import type { Storage } from './core/storage';
import { TurnTheScreen } from './core/turn';
import { createVoice } from './core/voice';
import type { Lines } from './games/satwa/content';
import type { Answer } from './games/satwa/engine/history';
import { Game } from './games/satwa/game';
import facts from './games/satwa/generated/facts.json';
import { loadLines, pictureOf, recordingOf, recordingsIn } from './games/satwa/load';
import { GrownUpsPage } from './games/satwa/screens/grown-ups';

const TITLE = 'Ekspedisi Satwa Nusantara';

interface Props {
  storage: Storage<Answer>;
  /** The language of the browser, until a grown-up has picked one. */
  locale: Locale;
}

export function App({ storage, locale: guessed }: Props) {
  const [settings, setSettings] = useState<Settings>(
    () =>
      storage.settings() ?? { locale: guessed, sound: true, captions: true, agreed: NOT_AGREED },
  );
  const [explorer, setExplorer] = useState<Explorer | null>(null);
  const [grownUps, setGrownUps] = useState<'away' | 'asked' | 'here'>('away');
  const upright = useUpright();

  const { sound, captions } = settings;
  const locale = explorer?.locale ?? settings.locale;
  const lines = useLines(locale);
  const voice = useVoice(locale, sound);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const agreed = hasAgreed(settings);
  useEffect(() => {
    if (agreed) void saveVoice(recordingsIn(locale), LOCALES.flatMap(recordingsIn));
  }, [agreed, locale]);
  if (!lines) return null;

  const change = (changed: Settings) => {
    setSettings(changed);
    storage.saveSettings(changed);
    // The language goes with the child who plays, and with whoever comes new.
    if (explorer && changed.locale !== settings.locale) {
      const moved = { ...explorer, locale: changed.locale };
      setExplorer(moved);
      storage.saveExplorer(moved);
    }
  };
  const leaveGrownUps = () => {
    setGrownUps('away');
  };

  let screen;
  if (!agreed)
    screen = (
      <FirstStart
        title={TITLE}
        picture={facts.animals.slice(0, 3).map(({ id }) => (
          <img key={id} src={pictureOf('animals', id)} alt="" class="w-1/4 landscape:w-1/3" />
        ))}
        locale={locale}
        onLocale={(chosen) => {
          setSettings({ ...settings, locale: chosen });
        }}
        onAgree={() => {
          change({ ...settings, agreed: { version: PRIVACY_VERSION, at: Date.now() } });
        }}
      />
    );
  else if (explorer && grownUps === 'asked')
    screen = (
      <Gate
        onBack={leaveGrownUps}
        onOpen={() => {
          setGrownUps('here');
        }}
      />
    );
  else if (explorer && grownUps === 'here')
    screen = (
      <GrownUpsPage
        {...{ storage, settings, explorer }}
        onSettings={change}
        onBack={leaveGrownUps}
        onDeleteExplorer={() => {
          storage.removeExplorer(explorer);
          setExplorer(null);
          leaveGrownUps();
        }}
        onDeleteAll={() => {
          storage.removeAll();
          setSettings({ ...settings, agreed: NOT_AGREED });
          setExplorer(null);
          leaveGrownUps();
        }}
      />
    );
  else
    screen = (
      <Stage hidden={upright}>
        <Game
          storage={storage}
          locale={settings.locale}
          explorer={explorer}
          onPlay={setExplorer}
          onGrownUps={() => {
            setGrownUps('asked');
          }}
        />
      </Stage>
    );

  // Only the game needs a screen held sideways. It waits behind the request to turn it.
  const mustTurn = upright && agreed && grownUps === 'away';
  const speech = { locale, lines, voice, captions };
  return (
    <main>
      <h1 class="sr-only">{TITLE}</h1>
      <SpeechProvider {...speech} hushed={mustTurn}>
        {screen}
      </SpeechProvider>
      {mustTurn && (
        <SpeechProvider {...speech}>
          <TurnTheScreen />
        </SpeechProvider>
      )}
    </main>
  );
}

function useVoice(locale: Locale, sound: boolean) {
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
  return voice;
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
