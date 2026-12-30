import { BadgePicture } from '../../../core/drawing/badges';
import {
  Caption,
  CORNER,
  cornerTop,
  EarButton,
  Press,
  RoundButton,
} from '../../../core/drawing/buttons';
import type { Explorer } from '../../../core/explorers';
import { useSaying, useSpeech } from '../../../core/speech';
import { useStage, type Kind } from '../../../core/stage';
import { colour } from '../../../core/theme';
import { Beach, Palm, Tent } from './scenery';

type Spot = [x: number, y: number, scale: number];
/**
 * Heights are measured from the bottom, so the camp stands on the sand on every screen. The buttons
 * are measured from the right, and their last number is their size.
 */
const LAYOUT: Record<Kind, { tent: Spot; palm: Spot; start: Spot; book: Spot; grownUp: Spot }> = {
  phone: {
    tent: [30, 54, 2.5],
    palm: [300, 68, 1.3],
    start: [176, 232, 172],
    book: [32, 202, 116],
    grownUp: [8, 84, 76],
  },
  tablet: {
    tent: [60, 120, 4.7],
    palm: [545, 160, 2.6],
    start: [318, 510, 290],
    book: [80, 480, 200],
    grownUp: [22, 140, 118],
  },
  panel: {
    tent: [120, 120, 6.4],
    palm: [800, 200, 4.2],
    start: [560, 520, 380],
    book: [240, 420, 260],
    grownUp: [40, 190, 150],
  },
};

interface Props {
  explorer: Explorer;
  onStart: () => void;
  onJournal: () => void;
  onGrownUps: () => void;
  /** Back to the question who is playing. */
  onLeave: () => void;
}

export function Camp({ explorer, onStart, onJournal, onGrownUps, onLeave }: Props) {
  const { words } = useSpeech();
  const { kind, w, h } = useStage();
  const { caption, repeat } = useSaying('phrase.camp');
  const { tent, palm, start, book, grownUp } = LAYOUT[kind];
  const { size, gap } = CORNER[kind];
  const at = ([x, y, scale]: Spot) =>
    `translate(${String(x)} ${String(h - y)}) scale(${String(scale)})`;
  const button = ([right, y, size]: Spot) => ({ x: w - right - size, y: h - y, size });
  return (
    <>
      <Beach />
      <g transform={at(palm)}>
        <Palm />
      </g>
      <g transform={at(tent)}>
        <Tent />
      </g>
      <Press label={words('label.change-explorer')} onPress={onLeave}>
        <BadgePicture x={gap} y={cornerTop(kind, h)} size={size} {...explorer} />
      </Press>
      <RoundButton
        {...button(start)}
        icon="boat"
        fill={colour.sun}
        label={words('label.start')}
        onPress={onStart}
      />
      <RoundButton
        {...button(book)}
        icon="book"
        fill={colour.foam}
        label={words('label.journal')}
        onPress={onJournal}
      />
      <RoundButton
        {...button(grownUp)}
        icon="grown-up"
        fill="#cfd9dc"
        label={words('label.grown-ups')}
        onPress={onGrownUps}
      />
      <Caption>{caption}</Caption>
      <EarButton onPress={repeat} />
    </>
  );
}
