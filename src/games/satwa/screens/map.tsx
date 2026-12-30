import type { TargetedMouseEvent } from 'preact';
import { useMemo } from 'preact/hooks';
import { spotOf, useDrag } from '../../../core/drag';
import { Caption, EarButton, HomeButton, RoundButton } from '../../../core/drawing/buttons';
import { Burst } from '../../../core/drawing/signs';
import type { Explorer } from '../../../core/explorers';
import { useReminder, useSaying, useSpeech } from '../../../core/speech';
import { useStage, type Kind } from '../../../core/stage';
import { colour, outline } from '../../../core/theme';
import { lineFor } from '../engine/line';
import type { Question } from '../engine/round';
import facts from '../generated/facts.json';
import { besideOf, centreOf, mapLayout, nearestPlace } from '../map/geography';
import { Boat } from './boat';
import { Island, type IslandState } from './island';
import { Picture } from './picture';
import { Sea } from './sea';

interface Props {
  question: Question;
  explorer: Explorer;
  onPick: (place: string) => void;
  onNext: () => void;
  onLeave: () => void;
}

/** The button to go on, measured from the bottom right corner. */
const NEXT: Record<Kind, { right: number; bottom: number; size: number }> = {
  phone: { right: 22, bottom: 10, size: 86 },
  tablet: { right: 58, bottom: 30, size: 140 },
  panel: { right: 40, bottom: 40, size: 180 },
};
/** Where the animal sits on a panel, and beside it the words, for the back of the class. */
const BOARD = {
  animal: { x: 150, y: 26, size: 440 },
  words: { x: 690, y: 90, w: 1100, h: 300, size: 100 },
};

/** Where does this animal live? The child taps an island, or drags the animal to it. */
export function MapScreen({ question, explorer, onPick, onNext, onLeave }: Props) {
  const stage = useStage();
  const { kind, w, h } = stage;
  const { words } = useSpeech();
  const layout = useMemo(() => mapLayout(stage), [stage]);
  const { animal, choices, solved } = question;
  const line = lineFor(question);
  const { caption, repeat } = useSaying(line);
  useReminder(solved === null ? line : null, repeat);

  const pickNear = (x: number, y: number) => {
    const place = solved === null && nearestPlace(layout, kind, choices, [x, y]);
    if (place) onPick(place);
    return Boolean(place);
  };
  const { boat } = layout;
  const { moved, handlers } = useDrag((way, finger) => {
    const x = boat.x + boat.size / 2 + way.x;
    const y = boat.y + boat.size / 2 + way.y;
    // Children aim with the animal or with their finger, so either may reach the island.
    if (!pickNear(x, y)) pickNear(finger.x, finger.y);
  });
  const next = NEXT[kind];

  return (
    <>
      <g
        onClick={(event: TargetedMouseEvent<SVGGElement>) => {
          const { x, y } = spotOf(event, event.currentTarget);
          pickNear(x, y);
        }}
      >
        <Sea layout={layout} />
      </g>
      {facts.places
        .filter(({ id }) => choices.includes(id))
        .sort((a, b) => Number(a.bubble) - Number(b.bubble))
        .map(({ id, sign, bubble }) => (
          <Island
            key={id}
            {...{ id, sign, bubble, kind, layout }}
            label={words(`place.${id}.name`)}
            state={stateOf(id, question)}
            onPress={() => {
              onPick(id);
            }}
          />
        ))}

      {kind === 'panel' && (
        <>
          <Picture kind="animals" id={animal} {...BOARD.animal} />
          <rect
            x={120}
            y={446}
            width={500}
            height={22}
            rx={11}
            fill={colour.bark}
            {...outline(6)}
          />
        </>
      )}
      {solved === null ? (
        <g
          class={moved ? 'drag drag-held' : 'drag'}
          style={{ transform: `translate(${px(moved?.x)}, ${px(moved?.y)})` }}
          data-testid="animal"
          {...handlers}
        >
          <g
            transform={`translate(${String(boat.x)} ${String(boat.y)}) scale(${String(boat.size / 100)})`}
          >
            <Boat>
              <rect x={5} y={-6} width={90} height={100} fill={colour.white} fill-opacity={0} />
              <Picture kind="animals" id={animal} x={10} y={-6} size={80} />
            </Boat>
          </g>
        </g>
      ) : (
        <>
          <Landed
            animal={animal}
            place={solved}
            size={boat.size * (kind === 'phone' ? 0.9 : 0.72)}
          />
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

      <Caption box={kind === 'panel' ? BOARD.words : undefined}>{caption}</Caption>
      <HomeButton explorer={explorer} onPress={onLeave} />
      <EarButton onPress={repeat} />
    </>
  );
}

const px = (value = 0) => `${String(value)}px`;

function stateOf(id: string, { solved, removed, help, right }: Question): IslandState {
  if (solved !== null) return id === solved ? 'found' : 'quiet';
  if (removed.includes(id)) return 'gone';
  return help === 'glow' && right.includes(id) ? 'glowing' : 'open';
}

/** The animal beside its island, never on it, so the child still sees the place. */
function Landed({ animal, place, size }: { animal: string; place: string; size: number }) {
  const stage = useStage();
  const [x, y] = centreOf(mapLayout(stage), stage.kind, place);
  const [right, down] = besideOf(place);
  const cx = x + right * size;
  const cy = y + down * size;
  return (
    <g class="pop pointer-events-none">
      <Burst x={cx} y={cy - size * 0.36} r={size * 0.72} />
      <Picture kind="animals" id={animal} x={cx - size / 2} y={cy - size * 0.86} size={size} />
    </g>
  );
}
