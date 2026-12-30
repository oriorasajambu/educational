import { Caption, EarButton, HomeButton, RoundButton } from '../../../core/drawing/buttons';
import { Burst } from '../../../core/drawing/signs';
import { useSpeech } from '../../../core/speech';
import { useStage, type Kind } from '../../../core/stage';
import { colour } from '../../../core/theme';
import { stateOf } from '../engine/round';
import { animalOf } from '../load';
import { FoodCard } from './food-card';
import { Picture } from './picture';
import { useQuestion, type QuestionProps } from './question';
import { Scene } from './scene';

/**
 * Heights are measured from the bottom. The cards share the room to the right of the animal, up to
 * `right`, and are never wider than `w`. On a panel the ear button hangs beside them.
 */
const LAYOUT: Record<
  Kind,
  {
    animal: { left: number; bottom: number; size: number };
    cards: { right: number; bottom: number; w: number; h: number; gap: number };
    next: { right: number; bottom: number; size: number };
  }
> = {
  phone: {
    animal: { left: 0.045, bottom: 6, size: 262 },
    cards: { right: 14, bottom: 48, w: 118, h: 190, gap: 14 },
    next: { right: 22, bottom: 14, size: 90 },
  },
  tablet: {
    animal: { left: 0.047, bottom: 30, size: 540 },
    cards: { right: 18, bottom: 170, w: 184, h: 300, gap: 18 },
    next: { right: 30, bottom: 34, size: 150 },
  },
  panel: {
    animal: { left: 0.078, bottom: 20, size: 730 },
    cards: { right: 200, bottom: 80, w: 230, h: 360, gap: 26 },
    next: { right: 40, bottom: 40, size: 180 },
  },
};
const MOST_CARDS = 3;

/** What does this animal eat? The child taps a card, or drags it to the animal. */
export function HabitatScreen({ question, explorer, onPick, onNext, onLeave }: QuestionProps) {
  const { kind, w, h } = useStage();
  const { words } = useSpeech();
  const { caption, repeat } = useQuestion(question);
  const { animal, choices, solved } = question;

  const { animal: stand, cards, next } = LAYOUT[kind];
  const { size } = stand;
  const left = w * stand.left;
  const top = h - stand.bottom - size;
  const room = w - cards.right - (left + size);
  const cardW = Math.min(cards.w, (room - (MOST_CARDS - 1) * cards.gap) / MOST_CARDS);
  const width = choices.length * cardW + (choices.length - 1) * cards.gap;
  const firstCard = left + size + (room - width) / 2;
  const reaches = (x: number, y: number) =>
    Math.hypot(x - (left + size / 2), y - (top + size / 2)) < size * 0.6;

  return (
    <>
      <Scene habitat={animalOf(animal).habitat} w={w} h={h} />
      <ellipse
        cx={left + size / 2}
        cy={top + size * 0.955}
        rx={size * 0.46}
        ry={size * 0.05}
        fill={colour.ink}
        opacity={0.22}
      />
      <g class={solved === null ? '' : 'happy'} data-testid="hungry">
        <Picture kind="animals" id={animal} x={left} y={top} size={size} />
      </g>

      {solved === null ? (
        choices.map((food, i) => (
          <FoodCard
            key={food}
            food={food}
            state={stateOf(question, food)}
            x={firstCard + i * (cardW + cards.gap)}
            y={h - cards.bottom - cards.h}
            w={cardW}
            h={cards.h}
            reaches={reaches}
            onPick={() => {
              onPick(food);
            }}
          />
        ))
      ) : (
        <>
          <g class="pop pointer-events-none">
            <Burst x={left + size * 1.17} y={top + size * 0.6} r={size * 0.39} />
            <Picture
              kind="foods"
              id={solved}
              x={left + size * 0.92}
              y={top + size * 0.35}
              size={size * 0.5}
            />
          </g>
          <RoundButton
            x={w - next.right - next.size}
            y={h - next.bottom - next.size}
            size={next.size}
            icon="next"
            fill={colour.sun}
            label={words('label.next')}
            onPress={onNext}
          />
        </>
      )}

      <Caption>{caption}</Caption>
      <HomeButton explorer={explorer} onPress={onLeave} />
      <EarButton onPress={repeat} />
    </>
  );
}
