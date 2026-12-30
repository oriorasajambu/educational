import type { JSX } from 'preact';
import { BADGE_COLOURS, type Badge, type BadgeColour } from '../explorers';
import { colour, outline } from '../theme';

const white = { fill: colour.white, ...outline(5) };
const line = { fill: 'none', ...outline(5) };

/** White pictures in a box of 100 by 100, for on top of the explorer's colour. */
const pictures: Record<Badge, JSX.Element> = {
  leaf: (
    <>
      <path d="M50 84C22 62 26 30 50 14C74 30 78 62 50 84Z" {...white} />
      <path d="M50 84V40" {...line} />
    </>
  ),
  wave: (
    <path
      d="M12 72C12 38 38 20 62 26C80 31 84 50 70 54C62 56 56 50 58 44C44 44 44 68 88 72Z"
      {...white}
    />
  ),
  mountain: (
    <>
      <path d="M10 78L40 24L56 50L64 40L90 78Z" {...white} />
      <path d="M29 44l9 6l10 -6" {...line} />
    </>
  ),
  sun: (
    <>
      <path
        d="M50 10v10M50 80v10M10 50h10M80 50h10M22 22l7 7M71 71l7 7M78 22l-7 7M29 71l-7 7"
        fill="none"
        {...outline(7)}
      />
      <circle cx={50} cy={50} r={21} {...white} />
    </>
  ),
  shell: (
    <>
      <path d="M50 82C40 82 14 58 16 40C22 20 78 20 84 40C86 58 60 82 50 82Z" {...white} />
      <path d="M50 78V30M44 76L30 34M56 76L70 34" {...line} />
    </>
  ),
  feather: (
    <>
      <path d="M22 84C22 48 44 18 80 14C82 46 62 70 34 72Z" {...white} />
      <path d="M18 88C32 62 46 46 62 32" {...line} />
    </>
  ),
  star: <path d="M50 14L61 38L87 41L68 59L73 85L50 72L27 85L32 59L13 41L39 38Z" {...white} />,
  boat: (
    <>
      <path d="M50 14V60H20Z" {...white} />
      <path d="M12 66H88L74 86H26Z" {...white} />
    </>
  ),
};

interface Props {
  x: number;
  y: number;
  size: number;
  badge: Badge;
  /** Without a colour the badge is grey: one that could be picked, but isn't. */
  colour: BadgeColour | null;
}

export function BadgePicture({ x, y, size, badge, colour: name }: Props) {
  return (
    <g transform={`translate(${String(x)} ${String(y)}) scale(${String(size / 100)})`}>
      <circle
        cx={50}
        cy={50}
        r={47}
        fill={name ? BADGE_COLOURS[name] : '#5d7a86'}
        {...outline(5)}
      />
      <g transform="translate(17 17) scale(0.66)">{pictures[badge]}</g>
    </g>
  );
}
