import type { JSX } from 'preact';
import { colour } from '../../../core/theme';
import { Wave } from './scenery';

interface Props {
  habitat: string;
  w: number;
  h: number;
}

/** The place where an animal lives, drawn for any size. Everything grows with the height. */
export function Scene({ habitat, ...size }: Props) {
  const draw = SCENES[habitat];
  if (!draw) throw new Error(`There is no picture of ${habitat}`);
  return draw(size);
}

type Size = Omit<Props, 'habitat'>;
const n = (value: number) => String(Math.round(value * 10) / 10);

/** Draws something a number of times, evenly spread over the width. */
const row = (count: number, w: number, draw: (x: number, i: number) => JSX.Element) =>
  Array.from({ length: count }, (_, i) => <g key={i}>{draw((i + 0.5) * (w / count), i)}</g>);
const every = (i: number, times: number) => i % times;

/** The top of a tree. */
function Leaves({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  return (
    <path
      transform={`translate(${n(x)} ${n(y)}) scale(${n(r)})`}
      d="M-1 0A.5 .5 0 0 1 -.64 -.62A.66 .66 0 0 1 .6 -.66A.52 .52 0 0 1 1 0Z"
      fill={fill}
    />
  );
}

/** A hill or a bank: `rise` is how far its waves go up, as a share of the height. */
const Ground = ({ w, h, top, rise, fill }: Size & { top: number; rise: number; fill: string }) => (
  <path
    d={`M0 ${n(h * top)}Q${n(w * 0.25)} ${n(h * (top - rise))} ${n(w * 0.5)} ${n(h * top)}T${n(w)} ${n(h * top)}V${n(h)}H0Z`}
    fill={fill}
  />
);

const Fern = ({ x, y, h }: { x: number; y: number; h: number }) => (
  <path
    transform={`translate(${n(x)} ${n(y)}) scale(${n(h / 100)})`}
    d="M0 0q-10 -3 -13 -13q10 1 13 13q-1 -13 5 -18q3 10 -5 18q5 -10 14 -11q-3 9 -14 11Z"
    fill="#2f7a42"
  />
);

const SCENES: Record<string, (size: Size) => JSX.Element> = {
  'hutan-hujan': ({ w, h }) => (
    <>
      <rect width={w} height={h} fill="#bfe6cf" />
      {row(7, w, (x, i) => (
        <>
          <rect x={x - h * 0.02} y={h * 0.1} width={h * 0.04} height={h * 0.7} fill="#8cc9a5" />
          <Leaves x={x} y={h * (0.34 + every(i, 2) * 0.07)} r={h * 0.26} fill="#8cc9a5" />
        </>
      ))}
      {row(4, w, (x, i) => (
        <rect
          x={x + h * (every(i, 2) * 0.1 - 0.045)}
          width={h * 0.09}
          height={h * 0.8}
          fill="#4d8f63"
        />
      ))}
      {row(6, w, (x, i) => (
        <Leaves x={x} y={h * (0.17 + every(i, 2) * 0.05)} r={h * 0.32} fill="#3f8757" />
      ))}
      <Ground {...{ w, h }} top={0.74} rise={0.06} fill="#5fae58" />
      <Ground {...{ w, h }} top={0.86} rise={0.08} fill="#3f8f4a" />
      {row(5, w, (x) => (
        <Fern x={x} y={h * 0.79} h={h} />
      ))}
    </>
  ),

  'rawa-sungai': ({ w, h }) => (
    <>
      <rect width={w} height={h} fill="#cdeef0" />
      <circle cx={w * 0.8} cy={h * 0.2} r={h * 0.1} fill="#fff3c4" />
      {row(9, w, (x, i) => (
        <Leaves x={x} y={h * 0.5} r={h * (0.2 + every(i, 3) * 0.03)} fill="#93cfae" />
      ))}
      {row(4, w, (x, i) => {
        const at = x + h * (every(i, 2) ? 0.12 : -0.1);
        return (
          <>
            {/* Trees of the swamp stand on roots above the water. */}
            <path
              transform={`translate(${n(at)} 0) scale(${n(h / 100)})`}
              d="M0 30V68M0 52Q-9 56 -12 68M0 52Q9 56 12 68"
              fill="none"
              stroke="#7c5b40"
              stroke-width={2.8}
              stroke-linecap="round"
            />
            <Leaves x={at} y={h * 0.34} r={h * 0.24} fill="#3f9a5f" />
          </>
        );
      })}
      <rect y={h * 0.62} width={w} height={h * 0.38} fill="#4aa9b8" />
      {row(6, w, (x, i) => (
        <Wave x={x} y={h * (0.7 + every(i, 3) * 0.06)} w={h * 0.14} stroke="#9cd9e0" />
      ))}
      <Ground {...{ w, h }} top={0.87} rise={0.12} fill="#7da55a" />
    </>
  ),

  sabana: ({ w, h }) => (
    <>
      <rect width={w} height={h} fill="#fdeab8" />
      <circle cx={w * 0.77} cy={h * 0.25} r={h * 0.12} fill="#ffd36a" />
      <path
        d={`M0 ${n(h * 0.62)}L${n(w * 0.2)} ${n(h * 0.42)}L${n(w * 0.36)} ${n(h * 0.56)}L${n(w * 0.55)} ${n(h * 0.38)}L${n(w * 0.8)} ${n(h * 0.58)}L${n(w)} ${n(h * 0.46)}V${n(h)}H0Z`}
        fill="#e9c98a"
      />
      <Ground {...{ w, h }} top={0.64} rise={0.04} fill="#c9bd62" />
      {/* A few flat trees far apart: grass is what makes it a savanna. */}
      {row(3, w, (x, i) => {
        const at = x + h * (every(i, 2) ? 0.16 : -0.12);
        return (
          <>
            <path
              transform={`translate(${n(at)} 0) scale(${n(h / 100)})`}
              d="M0 78V52L-13 42M0 56L12 42"
              fill="none"
              stroke="#8f6440"
              stroke-width={2.8}
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <g transform={`translate(${n(at)} ${n(h * 0.45)}) scale(1.7 .72)`}>
              <Leaves x={0} y={0} r={h * 0.15} fill="#93a84d" />
            </g>
          </>
        );
      })}
      <Ground {...{ w, h }} top={0.76} rise={0.05} fill="#dcb45f" />
      {row(14, w, (x, i) => (
        <path
          transform={`translate(${n(x)} ${n(h * (0.84 + every(i, 3) * 0.06))}) scale(${n(h / 100)})`}
          d="M0 0L-3 -7M0 0L0 -9M0 0L3 -7"
          stroke={colour.bark}
          stroke-opacity={0.6}
          stroke-width={1.1}
          stroke-linecap="round"
        />
      ))}
    </>
  ),
};
