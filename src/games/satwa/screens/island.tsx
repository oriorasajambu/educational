import { Press } from '../../../core/drawing/buttons';
import { Hand } from '../../../core/drawing/signs';
import { Words } from '../../../core/drawing/words';
import type { Kind } from '../../../core/stage';
import { colour, outline } from '../../../core/theme';
import {
  anchorOf,
  centreOf,
  coastAbroadOf,
  coastOf,
  outlineOf,
  type MapLayout,
} from '../map/geography';

/**
 * How an island looks. `open` can be picked, `gone` was picked and wrong, `glowing` is the answer
 * after 3 misses, `found` was right, and `quiet` no longer matters.
 */
export type IslandState = 'open' | 'gone' | 'glowing' | 'found' | 'quiet';

interface Props {
  id: string;
  sign: string;
  label: string;
  bubble: boolean;
  state: IslandState;
  kind: Kind;
  layout: MapLayout;
  onPress: () => void;
}

/** Neighbours differ a little, so they don't look like one island. */
const GREEN: Record<string, string> = {
  sumatra: '#79c653',
  jawa: colour.leaf,
  bali: '#79c653',
  kalimantan: '#4aa65a',
  sulawesi: '#79c653',
  'nusa-tenggara': '#4aa65a',
  maluku: colour.leaf,
  papua: colour.leaf,
};
const FADED = { land: '#bfe3cf', line: '#5b8f93', sea: '#cfeaec' };

export function Island({ label, onPress, ...props }: Props) {
  const { state } = props;
  const canPress = state === 'open' || state === 'glowing';
  return (
    <Press label={label} disabled={!canPress} onPress={onPress}>
      <g class={state === 'gone' ? 'sink' : ''}>
        {props.bubble ? <Bubble {...props} /> : <Coast {...props} />}
      </g>
    </Press>
  );
}

type Drawing = Omit<Props, 'label' | 'onPress'>;

function look(state: IslandState, line: number) {
  const faded = state === 'gone' || state === 'quiet';
  return {
    faded,
    pen: {
      ...outline(faded ? line * 0.8 : line),
      ...(faded && { stroke: FADED.line }),
      ...(state === 'gone' && { 'stroke-dasharray': `${String(line * 2)} ${String(line * 2.4)}` }),
    },
  };
}

function Coast({ id, sign, state, kind, layout }: Drawing) {
  const { line, hit, label } = layout;
  const [cx, cy] = centreOf(layout, kind, id);
  const { faded, pen } = look(state, line);
  const coast = coastOf(layout, id);
  const abroad = coastAbroadOf(layout, id);
  return (
    <>
      {state === 'glowing' && (
        <g class="glow">
          <path d={coast} fill={colour.ink} {...outline(line * 9)} />
          <path d={coast} fill={colour.sun} {...outline(line * 7)} stroke={colour.sun} />
        </g>
      )}
      {!faded && (
        <path
          d={coast}
          transform={`translate(0 ${String(line * 1.4)})`}
          fill={colour.ink}
          {...outline(line)}
        />
      )}
      <path d={coast} fill={faded ? FADED.land : GREEN[id]} {...pen} />
      {abroad && (
        <>
          <clipPath id={`cut-${id}`}>
            <path d={coast} />
          </clipPath>
          <path
            clip-path={`url(#cut-${id})`}
            d={abroad}
            fill="#cfe9d6"
            stroke="#cfe9d6"
            stroke-width={line * 1.5}
          />
          <path d={coast} fill="none" {...pen} />
        </>
      )}
      <ellipse cx={cx} cy={cy} rx={hit * 1.15} ry={hit} fill={colour.white} fill-opacity={0} />
      {!faded && (
        <Words x={cx - 200} y={cy - label} w={400} h={label * 2} size={label} halo>
          {sign}
        </Words>
      )}
      {state === 'glowing' && (
        <Hand x={cx - label * 0.32} y={cy + label * 0.4} size={label * 3.2} />
      )}
    </>
  );
}

/** How wide the islands are in their bubble, and where they and their name stand in it. */
const IN_BUBBLE: Record<string, { width: number; land: number; name: number }> = {
  bali: { width: 1.15, land: -0.24, name: 0.58 },
  'nusa-tenggara': { width: 1.45, land: -0.42, name: 0.34 },
  maluku: { width: 1.05, land: -0.36, name: 0.52 },
};

function Bubble({ id, sign, state, kind, layout }: Drawing) {
  const { line, bubble: r, label } = layout;
  const [cx, cy] = centreOf(layout, kind, id);
  const [ax, ay] = anchorOf(layout, id);
  const { width, land, name } = IN_BUBBLE[id] ?? { width: 1, land: -0.3, name: 0.5 };
  const { faded, pen } = look(state, line);
  return (
    <>
      {state === 'glowing' && (
        <circle
          class="glow"
          cx={cx}
          cy={cy}
          r={r + line * 3}
          fill={colour.sun}
          {...outline(line)}
        />
      )}
      {Math.hypot(ax - cx, ay - cy) > r && (
        <>
          <path d={`M${String(ax)} ${String(ay)}L${String(cx)} ${String(cy)}`} {...outline(line)} />
          <circle cx={ax} cy={ay} r={line * 1.8} fill={colour.ink} />
        </>
      )}
      {!faded && <circle cx={cx} cy={cy + line * 1.3} r={r} fill={colour.ink} />}
      <circle cx={cx} cy={cy} r={r} fill={faded ? FADED.sea : colour.foam} {...pen} />
      <g transform={`translate(${String(cx)} ${String(cy + r * land)})`}>
        <path
          d={outlineOf(id, r * width)}
          fill={faded ? FADED.land : GREEN[id]}
          {...outline(line * 0.62)}
          {...(faded && { stroke: FADED.line })}
        />
      </g>
      {!faded && (
        <Words
          x={cx - r * 0.95}
          y={cy + r * name - label * 1.3}
          w={r * 1.9}
          h={label * 2.6}
          size={label}
          halo
        >
          {sign}
        </Words>
      )}
      {state === 'glowing' && <Hand x={cx + r * 0.45} y={cy - r * 0.3} size={label * 3.2} />}
    </>
  );
}
