import type { ComponentChildren } from 'preact';
import { useSpeech } from '../speech';
import { useStage, type Kind } from '../stage';
import { colour, outline } from '../theme';
import { icons, type Icon } from './icons';
import { Words } from './words';

interface PressProps {
  label: string;
  /** For a button that stays pressed, like the picked badge. */
  pressed?: boolean;
  onPress: () => void;
  children: ComponentChildren;
}

/** Makes a drawing work as a button, for a finger, a mouse, a keyboard and a screen reader. */
export function Press({ label, pressed, onPress, children }: PressProps) {
  return (
    <g
      class="press"
      role="button"
      tabindex={0}
      aria-label={label}
      aria-pressed={pressed}
      onClick={onPress}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        onPress();
      }}
    >
      {children}
    </g>
  );
}

interface RoundButtonProps {
  x: number;
  y: number;
  size: number;
  icon: Icon;
  label: string;
  /** Yellow is for going on and for hearing it again. Everything else stays pale. */
  fill?: string;
  onPress: () => void;
}

export function RoundButton({ x, y, size, icon, fill = colour.white, ...press }: RoundButtonProps) {
  return (
    <Press {...press}>
      <g transform={`translate(${String(x)} ${String(y)}) scale(${String(size / 100)})`}>
        <circle cx={50} cy={54} r={46} fill={colour.ink} />
        <circle cx={50} cy={49} r={46} fill={fill} {...outline(5)} />
        <g transform="translate(21 20) scale(0.58)">{icons[icon]}</g>
      </g>
    </Press>
  );
}

/** The size of the buttons in the corners, and how far they stay from the edge. */
export const CORNER: Record<Kind, { size: number; gap: number }> = {
  phone: { size: 76, gap: 8 },
  tablet: { size: 118, gap: 22 },
  panel: { size: 150, gap: 40 },
};
/** On a classroom panel the corner buttons hang lower, where a small child can reach them. */
export const cornerTop = (kind: Kind, h: number) =>
  kind === 'panel' ? h * 0.53 : CORNER[kind].gap;

/** In the left corner, for leaving a screen. */
export function BackButton({ onPress }: { onPress: () => void }) {
  const { kind, h } = useStage();
  const { words } = useSpeech();
  const { size, gap } = CORNER[kind];
  return (
    <RoundButton
      x={gap}
      y={cornerTop(kind, h)}
      size={size}
      icon="back"
      label={words('label.back')}
      onPress={onPress}
    />
  );
}

/** In the right corner of every screen that says something. */
export function EarButton({ onPress }: { onPress: () => void }) {
  const { kind, w, h } = useStage();
  const { words } = useSpeech();
  const { size, gap } = CORNER[kind];
  return (
    <RoundButton
      x={w - gap - size}
      y={cornerTop(kind, h)}
      size={size}
      icon="ear"
      fill={colour.sun}
      label={words('label.repeat')}
      onPress={onPress}
    />
  );
}

const CAPTION: Record<Kind, { top: number; side: number; h: number; size: number }> = {
  phone: { top: 10, side: 100, h: 62, size: 27 },
  tablet: { top: 26, side: 180, h: 112, size: 46 },
  panel: { top: 40, side: 240, h: 210, size: 92 },
};

/** What the voice says, on a white strip along the top. */
export function Caption({ children }: { children: string }) {
  const { kind, w } = useStage();
  const { captions } = useSpeech();
  const { top, side, h, size } = CAPTION[kind];
  const width = w - 2 * side;
  const corner = Math.min(h / 2, 40);
  return (
    <>
      {captions && (
        <g aria-hidden="true">
          <rect
            x={side}
            y={top + h * 0.05}
            width={width}
            height={h}
            rx={corner}
            fill={colour.ink}
          />
          <rect
            x={side}
            y={top}
            width={width}
            height={h}
            rx={corner}
            fill={colour.white}
            {...outline(Math.max(3, size * 0.12))}
          />
          <Words x={side + corner} y={top} w={width - 2 * corner} h={h} size={size}>
            {children}
          </Words>
        </g>
      )}
      <foreignObject width={1} height={1}>
        <p class="sr-only" aria-live="polite">
          {children}
        </p>
      </foreignObject>
    </>
  );
}
