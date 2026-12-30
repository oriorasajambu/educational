import { useState } from 'preact/hooks';
import type { Explorer } from '../../core/explorers';
import type { Locale } from '../../core/locale';
import type { Storage } from '../../core/storage';
import type { Answer } from './engine/history';
import { Expedition } from './expedition';
import { Camp } from './screens/camp';
import { Explorers } from './screens/explorers';
import { NewExplorer } from './screens/new-explorer';

interface Props {
  storage: Storage<Answer>;
  /** The language of the device, which a new explorer starts with. */
  locale: Locale;
  /** Who is playing, or null while that is still the question. */
  explorer: Explorer | null;
  onPlay: (explorer: Explorer | null) => void;
}

/** Which screen shows, and what each one leads to. */
export function Game({ storage, locale, explorer, onPlay }: Props) {
  const [picking, setPicking] = useState(false);
  const [travelling, setTravelling] = useState(false);

  if (explorer && travelling) {
    return (
      <Expedition
        storage={storage}
        explorer={explorer}
        onEnd={() => {
          setTravelling(false);
        }}
      />
    );
  }
  if (explorer) {
    return (
      <Camp
        explorer={explorer}
        onStart={() => {
          setTravelling(true);
        }}
        onLeave={() => {
          onPlay(null);
        }}
      />
    );
  }
  if (picking) {
    return (
      <NewExplorer
        explorers={storage.explorers()}
        onDone={(look) => {
          const created = { id: crypto.randomUUID(), locale, ...look };
          storage.saveExplorer(created);
          setPicking(false);
          onPlay(created);
        }}
        onBack={() => {
          setPicking(false);
        }}
      />
    );
  }
  return (
    <Explorers
      explorers={storage.explorers()}
      locale={locale}
      onChoose={onPlay}
      onNew={() => {
        setPicking(true);
      }}
    />
  );
}
