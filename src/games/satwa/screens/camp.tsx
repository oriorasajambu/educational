import { Caption, EarButton } from '../../../core/drawing/buttons';
import { useSaying } from '../../../core/speech';
import { useStage, type Kind } from '../../../core/stage';
import { Beach, Palm, Tent } from './scenery';

type Spot = [x: number, y: number, scale: number];
/** Heights are measured from the bottom, so the camp stands on the sand on every screen. */
const LAYOUT: Record<Kind, { tent: Spot; palm: Spot }> = {
  phone: { tent: [30, 54, 2.5], palm: [300, 68, 1.3] },
  tablet: { tent: [60, 120, 4.7], palm: [545, 160, 2.6] },
  panel: { tent: [120, 120, 6.4], palm: [800, 200, 4.2] },
};

export function Camp() {
  const { kind, h } = useStage();
  const { caption, repeat } = useSaying('phrase.camp');
  const { tent, palm } = LAYOUT[kind];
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
      <Caption>{caption}</Caption>
      <EarButton onPress={repeat} />
    </>
  );
}
