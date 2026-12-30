import { useState } from 'preact/hooks';
import type { Explorer } from '../../core/explorers';
import { useSpeech } from '../../core/speech';
import type { Storage } from '../../core/storage';
import type { Animal } from './content';
import { planExpedition } from './engine/expedition';
import { resultsOf, stepOf, type Answer } from './engine/history';
import { askFood, askPlace, pick, type Question, type Step } from './engine/round';
import facts from './generated/facts.json';
import { animalOf } from './load';
import { End } from './screens/end';
import { HabitatScreen } from './screens/habitat';
import { MapScreen } from './screens/map';
import { AnimalPage } from './screens/page';

interface Props {
  storage: Storage<Answer>;
  explorer: Explorer;
  /** Leaving early keeps every animal that was fed. */
  onHome: () => void;
  onJournal: () => void;
  onAgain: () => void;
}

/** One animal: first its island, then its food, then its page in the journal. */
interface Turn {
  /** The place of this animal in the expedition. */
  index: number;
  round: string;
  /** Stays the same for both questions, even when this animal moves the child up. */
  step: Step;
  question: Question;
  showsPage: boolean;
}

/** A few animals in a row, and everyone together at the end. Every pick is saved as it happens. */
export function Expedition({ storage, explorer, onHome, onJournal, onAgain }: Props) {
  const { words } = useSpeech();
  const results = () => resultsOf(storage.answersOf(explorer));
  const begin = (animal: Animal | undefined, index: number): Turn | null => {
    if (!animal) return null;
    const step = stepOf(results());
    const question = askPlace(animal, facts, step, Math.random);
    return { index, round: crypto.randomUUID(), step, question, showsPage: false };
  };

  const [animals] = useState(() => planExpedition(facts.animals, results(), Math.random));
  const [turn, setTurn] = useState(() => begin(animals[0], 0));
  if (!turn)
    return (
      <End animals={animals.map(({ id }) => id)} {...{ explorer, onHome, onJournal, onAgain }} />
    );

  const onPick = (choice: string) => {
    const { question, picked } = pick(turn.question, choice);
    if (!picked) return;
    const { animal, phase } = question;
    storage.addAnswer(explorer, {
      ...{ id: crypto.randomUUID(), round: turn.round, animal, phase, at: Date.now() },
      ...picked,
    });
    setTurn({ ...turn, question });
  };
  const onNext = () => {
    const { index, step, question, showsPage } = turn;
    if (question.phase === 'place')
      setTurn({ ...turn, question: askFood(animalOf(question.animal), step, Math.random) });
    else if (!showsPage) setTurn({ ...turn, showsPage: true });
    else {
      const next = begin(animals[index + 1], index + 1);
      setTurn(next);
      if (!next) storage.keep(explorer);
    }
  };

  if (turn.showsPage)
    return (
      <AnimalPage
        animal={turn.question.animal}
        explorer={explorer}
        next={{ icon: 'next', label: words('label.next'), go: onNext }}
        onHome={onHome}
      />
    );
  const Screen = turn.question.phase === 'place' ? MapScreen : HabitatScreen;
  return (
    <Screen
      key={turn.round}
      question={turn.question}
      explorer={explorer}
      onPick={onPick}
      onNext={onNext}
      onHome={onHome}
    />
  );
}
