import type { ComponentChildren } from 'preact';
import type { useDrag } from '../drag';
import type { Explorer } from '../explorers';
import { useSpeech } from '../speech';
import { useStage, type Kind } from '../stage';
import { colour, outline } from '../theme';
import { BadgePicture } from './badges';
import { icons, type Icon } from './icons';
import { Words } from './words';

interface PressProps {
  label: string;
  /** For a button that stays pressed, like the picked badge. */
  pressed?: boolean;
  /** Stays in place and keeps the keyboard focus, but does nothing. */
  disabled?: boolean;
  onPress: () => void;
  /** For a button that can be dragged too. */
  drag?: ReturnType<typeof useDrag>['handlers'] | undefined;
  children: ComponentChildren;
}

/** Makes a drawing work as a button, for a finger, a mouse, a keyboard and a screen reader. */
export function Press({ label, pressed, disabled, onPress, drag, children }: PressProps) {
  const press = () => {
    if (!disabled) onPress();
  };
  return (
    <g
      class="press"
      role="button"
      tabindex={0}
      aria-label={label}
      aria-pressed={pressed}
      aria-disabled={disabled}
      {...drag}
      onClick={press}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        press();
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

/** In the left corner: back to base camp, with the badge of whoever is playing. */
export function HomeButton({ explorer, onPress }: { explorer: Explorer; onPress: () => void }) {
  const { kind, h } = useStage();
  const { words } = useSpeech();
  const { size, gap } = CORNER[kind];
  const y = cornerTop(kind, h);
  return (
    <>
      <RoundButton
        x={gap}
        y={y}
        size={size}
        icon="home"
        label={words('label.home')}
        onPress={onPress}
      />
      <g class="pointer-events-none">
        <BadgePicture
          x={gap + size * 0.72}
          y={y + size * 0.64}
          size={size * 0.46}
          badge={explorer.badge}
          colour={explorer.colour}
        />
      </g>
    </>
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

interface CaptionProps {
  /** A place of its own, for a screen with a picture in the way. */
  box?: { x: number; y: number; w: number; h: number; size: number } | undefined;
  children: string;
}

/** What the voice says, on a white strip along the top. */
export function Caption({ box, children }: CaptionProps) {
  const { kind, w } = useStage();
  const { captions } = useSpeech();
  const strip = CAPTION[kind];
  const {
    x,
    y,
    w: width,
    h,
    size,
  } = box ?? { x: strip.side, y: strip.top, w: w - 2 * strip.side, h: strip.h, size: strip.size };
  const corner = Math.min(h / 2, 40);
  return (
    <>
      {captions && (
        <g aria-hidden="true">
          <rect x={x} y={y + h * 0.05} width={width} height={h} rx={corner} fill={colour.ink} />
          <rect
            x={x}
            y={y}
            width={width}
            height={h}
            rx={corner}
            fill={colour.white}
            {...outline(Math.max(3, size * 0.12))}
          />
          <Words x={x + corner} y={y} w={width - 2 * corner} h={h} size={size}>
            {children}
          </Words>
        </g>
      )}
      <LiveWords>{children}</LiveWords>
    </>
  );
}

/** What the voice says, for a screen reader. Every screen that speaks has one. */
export const LiveWords = ({ children }: { children: string }) => (
  <foreignObject width={1} height={1}>
    <p class="sr-only" aria-live="polite">
      {children}
    </p>
  </foreignObject>
);
