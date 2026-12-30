import { Press } from '../../../core/drawing/buttons';
import { useDrag } from '../../../core/drag';
import { Hand } from '../../../core/drawing/signs';
import { Words } from '../../../core/drawing/words';
import { useSpeech } from '../../../core/speech';
import { colour, outline } from '../../../core/theme';
import type { ChoiceState } from '../engine/round';
import { Picture } from './picture';

interface Props {
  food: string;
  state: ChoiceState;
  x: number;
  y: number;
  w: number;
  h: number;
  onPick: () => void;
  /** Whether a card that was let go here was given to the animal. */
  reaches: (x: number, y: number) => boolean;
}

/** A card with a food on it. The child taps it, or drags it to the animal. */
export function FoodCard({ food, state, x, y, w, h, onPick, reaches }: Props) {
  const { words } = useSpeech();
  const name = words(`food.${food}.name`);
  const gone = state === 'gone';
  const { look, handlers } = useDrag((way, finger) => {
    if (reaches(x + w / 2 + way.x, y + h / 2 + way.y) || reaches(finger.x, finger.y)) onPick();
  });

  const line = Math.max(3, w * 0.028);
  const box = { x, y, width: w, height: h, rx: w * 0.14 };
  return (
    <Press label={name} disabled={gone} onPress={onPick} drag={gone ? undefined : handlers}>
      <g {...(!gone && look)}>
        <g class={gone ? 'sink' : ''}>
          {state === 'glowing' && (
            <rect
              class="glow"
              x={x - line * 3.4}
              y={y - line * 3.4}
              width={w + line * 6.8}
              height={h + line * 6.8}
              rx={w * 0.21}
              fill={colour.sun}
              {...outline(line * 0.8)}
            />
          )}
          {!gone && <rect {...box} y={y + line * 1.8} fill={colour.ink} />}
          <rect
            {...box}
            fill={gone ? '#eef3ee' : colour.white}
            {...outline(line)}
            {...(gone && { stroke: '#5b8f93', 'stroke-dasharray': String(line * 2.4) })}
          />
          <g opacity={gone ? 0.35 : 1}>
            <Picture kind="foods" id={food} x={x + w * 0.08} y={y + h * 0.06} size={w * 0.84} />
          </g>
          <Words
            x={x + w * 0.05}
            y={y + h * 0.66}
            w={w * 0.9}
            h={h * 0.3}
            size={w * 0.165}
            fill={gone ? '#4b6a74' : colour.ink}
          >
            {name}
          </Words>
          {state === 'glowing' && <Hand x={x + w * 0.42} y={y + h * 0.36} size={w * 0.5} />}
        </g>
      </g>
    </Press>
  );
}
