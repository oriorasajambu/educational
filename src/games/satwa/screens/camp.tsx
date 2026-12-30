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
 * Heights are measured from the bottom, so the camp stands on the sand on every screen. The start
 * button is placed by its share of the width, and its last number is its size.
 */
const LAYOUT: Record<Kind, { tent: Spot; palm: Spot; start: Spot }> = {
  phone: { tent: [30, 54, 2.5], palm: [300, 68, 1.3], start: [0.565, 232, 172] },
  tablet: { tent: [60, 120, 4.7], palm: [545, 160, 2.6], start: [0.525, 510, 290] },
  panel: { tent: [120, 120, 6.4], palm: [800, 200, 4.2], start: [0.51, 520, 380] },
};

interface Props {
  explorer: Explorer;
  onStart: () => void;
  /** Back to the question who is playing. */
  onLeave: () => void;
}

export function Camp({ explorer, onStart, onLeave }: Props) {
  const { words } = useSpeech();
  const { kind, w, h } = useStage();
  const { caption, repeat } = useSaying('phrase.camp');
  const { tent, palm, start } = LAYOUT[kind];
  const { size, gap } = CORNER[kind];
  const at = ([x, y, scale]: Spot) =>
    `translate(${String(x)} ${String(h - y)}) scale(${String(scale)})`;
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
        x={start[0] * w}
        y={h - start[1]}
        size={start[2]}
        icon="boat"
        fill={colour.sun}
        label={words('label.start')}
        onPress={onStart}
      />
      <Caption>{caption}</Caption>
      <EarButton onPress={repeat} />
    </>
  );
}
