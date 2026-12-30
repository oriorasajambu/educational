import { colour } from '../theme';

/** Widths of Andika Bold, in hundredths of the letter size. Measured from the font itself. */
const WIDTHS: [number, string][] = [
  [27, ' '],
  [31, "'il"],
  [33, ',j'],
  [35, '.:;'],
  [38, '!’'],
  [39, 'f'],
  [43, '()t-'],
  [50, 'cJIrsz'],
  [54, 'evy?/'],
  [58, 'kogxbqLEF+×'],
  [61, 'hpdnau0123456789SZPT'],
  [67, 'RXYBCK'],
  [74, 'GVADOUHNQ'],
  [77, 'w'],
  [88, 'mM'],
  [104, 'W'],
];
const widthOf = new Map(
  WIDTHS.flatMap(([width, letters]) => Array.from(letters, (l) => [l, width] as const)),
);
const UNKNOWN = 75;

export const measureWords = (words: string, size: number): number =>
  (Array.from(words).reduce((sum, letter) => sum + (widthOf.get(letter) ?? UNKNOWN), 0) * size) /
  100;

function wrap(words: string, width: number, size: number): string[] {
  const rows: string[] = [];
  let row = '';
  for (const word of words.split(' ')) {
    const longer = row ? `${row} ${word}` : word;
    if (row && measureWords(longer, size) > width) {
      rows.push(row);
      row = word;
    } else row = longer;
  }
  return [...rows, row];
}

const ROW = 1.22;
const SMALLEST = 0.4;

/** Finds the largest letters, up to `size`, with which the words fit the box. */
export function fitWords(words: string, width: number, height: number, size: number) {
  let fitted = size;
  let rows = wrap(words, width, fitted);
  const tooBig = () =>
    rows.length * fitted * ROW > height || rows.some((row) => measureWords(row, fitted) > width);
  while (tooBig() && fitted > size * SMALLEST) {
    fitted *= 0.95;
    rows = wrap(words, width, fitted);
  }
  // Even the rows out, so no word is left alone on the last one.
  for (let narrower = width; rows.length > 1; narrower *= 0.97) {
    const even = wrap(words, narrower * 0.97, fitted);
    const tooNarrow = even.some((row) => measureWords(row, fitted) > narrower * 0.97);
    if (even.length > rows.length || tooNarrow) break;
    rows = even;
  }
  return { rows, size: fitted };
}

interface Props {
  x: number;
  y: number;
  w: number;
  h: number;
  /** The largest letters to use. */
  size: number;
  align?: 'middle' | 'start';
  fill?: string;
  /** A light edge around the letters, for words on top of a picture. */
  halo?: boolean;
  /** Thinner letters, for a whole sentence. */
  light?: boolean;
  lang?: string | undefined;
  children: string;
}

/** Words in a box, centred from top to bottom. */
export function Words({
  x,
  y,
  w,
  h,
  align = 'middle',
  fill = colour.ink,
  halo,
  light,
  ...props
}: Props) {
  const { rows, size } = fitWords(props.children, w, h, props.size);
  const left = align === 'middle' ? x + w / 2 : x;
  const top = y + h / 2 - ((rows.length - 1) * size * ROW) / 2 + size * 0.35;
  return (
    <text
      lang={props.lang}
      font-size={size}
      class={light ? 'font-sans' : 'font-sans font-bold'}
      text-anchor={align}
      fill={fill}
      {...(halo && {
        stroke: colour.white,
        'stroke-width': size * 0.26,
        'stroke-linejoin': 'round',
        'paint-order': 'stroke',
      })}
    >
      {rows.map((row, i) => (
        <tspan key={i} x={left} y={top + i * size * ROW}>
          {/* The space keeps the words apart for a screen reader. */}
          {i < rows.length - 1 ? `${row} ` : row}
        </tspan>
      ))}
    </text>
  );
}
