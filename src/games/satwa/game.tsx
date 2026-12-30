import { useEffect, useState } from 'preact/hooks';
import type { Explorer } from '../../core/explorers';
import type { Locale } from '../../core/locale';
import { takeNewVersion } from '../../core/offline/client';
import type { Storage } from '../../core/storage';
import { foundAnimals, resultsOf, type Answer } from './engine/history';
import { Expedition } from './expedition';
import { Camp } from './screens/camp';
import { Explorers } from './screens/explorers';
import { Journal } from './screens/journal';
import { NewExplorer } from './screens/new-explorer';

interface Props {
  storage: Storage<Answer>;
  /** The language of the device, which a new explorer starts with. */
  locale: Locale;
  /** Who is playing, or null while that is still the question. */
  explorer: Explorer | null;
  onPlay: (explorer: Explorer | null) => void;
  onGrownUps: () => void;
}

/** Which screen shows, and what each one leads to. */
export function Game({ explorer, ...props }: Props) {
  if (!explorer) return <WhoPlays {...props} />;
  // The key makes sure that nothing of one child is left when another one plays.
  return <Playing key={explorer.id} explorer={explorer} {...props} />;
}

function WhoPlays({ storage, locale, onPlay }: Omit<Props, 'explorer' | 'onGrownUps'>) {
  // Nobody plays yet, so this is the moment for a new version.
  useEffect(() => {
    void takeNewVersion();
  }, []);
  const [isNew, setIsNew] = useState(false);
  if (!isNew)
    return (
      <Explorers
        explorers={storage.explorers()}
        locale={locale}
        onChoose={onPlay}
        onNew={() => {
          setIsNew(true);
        }}
      />
    );
  return (
    <NewExplorer
      explorers={storage.explorers()}
      onDone={(look) => {
        const created = { id: crypto.randomUUID(), locale, ...look };
        storage.saveExplorer(created);
        onPlay(created);
      }}
      onBack={() => {
        setIsNew(false);
      }}
    />
  );
}

type Place = { at: 'camp' } | { at: 'journal' } | { at: 'expedition'; trip: string };

function Playing({ storage, explorer, onPlay, onGrownUps }: Props & { explorer: Explorer }) {
  const [place, setPlace] = useState<Place>({ at: 'camp' });
  const toCamp = () => {
    setPlace({ at: 'camp' });
  };
  const toJournal = () => {
    setPlace({ at: 'journal' });
  };
  const toExpedition = () => {
    setPlace({ at: 'expedition', trip: crypto.randomUUID() });
  };

  switch (place.at) {
    case 'camp':
      return (
        <Camp
          explorer={explorer}
          onStart={toExpedition}
          onJournal={toJournal}
          onGrownUps={onGrownUps}
          onLeave={() => {
            onPlay(null);
          }}
        />
      );
    case 'journal':
      return (
        <Journal
          found={foundAnimals(resultsOf(storage.answersOf(explorer)))}
          explorer={explorer}
          onHome={toCamp}
        />
      );
    case 'expedition':
      return (
        <Expedition
          key={place.trip}
          storage={storage}
          explorer={explorer}
          onHome={toCamp}
          onJournal={toJournal}
          onAgain={toExpedition}
        />
      );
  }
}
