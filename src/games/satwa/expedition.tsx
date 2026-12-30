import { useState } from 'preact/hooks';
import type { Explorer } from '../../core/explorers';
import type { Storage } from '../../core/storage';
import type { Animal } from './content';
import { planExpedition } from './engine/expedition';
import { resultsOf, stepOf, type Answer } from './engine/history';
import { askPlace, pick, type Question } from './engine/round';
import facts from './generated/facts.json';
import { MapScreen } from './screens/map';

interface Props {
  storage: Storage<Answer>;
  explorer: Explorer;
  /** After the last animal, or when the child goes home early. */
  onEnd: () => void;
}

interface Turn {
  /** The place of this animal in the expedition. */
  index: number;
  round: string;
  question: Question;
}

/** A few animals in a row, one question at a time. Every pick is saved as it happens. */
export function Expedition({ storage, explorer, onEnd }: Props) {
  const results = () => resultsOf(storage.answersOf(explorer));
  const ask = (animal: Animal | undefined, index: number): Turn | null =>
    animal
      ? {
          index,
          round: crypto.randomUUID(),
          question: askPlace(animal, facts, stepOf(results()), Math.random),
        }
      : null;

  const [animals] = useState(() => planExpedition(facts.animals, results(), Math.random));
  const [turn, setTurn] = useState(() => ask(animals[0], 0));
  if (!turn) return null;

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
    const index = turn.index + 1;
    const next = ask(animals[index], index);
    if (next) setTurn(next);
    else onEnd();
  };

  return (
    <MapScreen
      key={turn.round}
      question={turn.question}
      explorer={explorer}
      onPick={onPick}
      onNext={onNext}
      onLeave={onEnd}
    />
  );
}
