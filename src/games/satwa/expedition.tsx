import { useState } from 'preact/hooks';
import type { Explorer } from '../../core/explorers';
import type { Storage } from '../../core/storage';
import type { Animal } from './content';
import { planExpedition } from './engine/expedition';
import { resultsOf, stepOf, type Answer } from './engine/history';
import { askFood, askPlace, pick, type Question, type Step } from './engine/round';
import facts from './generated/facts.json';
import { animalOf } from './load';
import { HabitatScreen } from './screens/habitat';
import { MapScreen } from './screens/map';

interface Props {
  storage: Storage<Answer>;
  explorer: Explorer;
  /** After the last animal, or when the child goes home early. */
  onEnd: () => void;
}

/** One animal: first its island, then its food. */
interface Turn {
  /** The place of this animal in the expedition. */
  index: number;
  round: string;
  /** Stays the same for both questions, even when this animal moves the child up. */
  step: Step;
  question: Question;
}

/** A few animals in a row, one question at a time. Every pick is saved as it happens. */
export function Expedition({ storage, explorer, onEnd }: Props) {
  const results = () => resultsOf(storage.answersOf(explorer));
  const begin = (animal: Animal | undefined, index: number): Turn | null => {
    if (!animal) return null;
    const step = stepOf(results());
    const question = askPlace(animal, facts, step, Math.random);
    return { index, round: crypto.randomUUID(), step, question };
  };

  const [animals] = useState(() => planExpedition(facts.animals, results(), Math.random));
  const [turn, setTurn] = useState(() => begin(animals[0], 0));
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
    const { index, step, question } = turn;
    if (question.phase === 'place') {
      setTurn({ ...turn, question: askFood(animalOf(question.animal), step, Math.random) });
      return;
    }
    const next = begin(animals[index + 1], index + 1);
    if (next) setTurn(next);
    else onEnd();
  };

  const Screen = turn.question.phase === 'place' ? MapScreen : HabitatScreen;
  return (
    <Screen
      key={turn.round}
      question={turn.question}
      explorer={explorer}
      onPick={onPick}
      onNext={onNext}
      onLeave={onEnd}
    />
  );
}
