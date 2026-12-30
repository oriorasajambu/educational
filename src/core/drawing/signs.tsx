import { colour, outline } from '../theme';

/** A pointing hand of 100 high. The tip of its finger is at 42,4. */
export function Hand({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${String(x)} ${String(y)}) scale(${String(size / 100)})`}>
      <path
        class="point"
        d="M34 52V16C34 4 50 4 50 16V44L78 50C90 53 92 62 90 72L86 94H46L18 68C10 58 22 48 34 58Z"
        fill={colour.white}
        {...outline(7)}
      />
    </g>
  );
}

const RAYS = 12;
const star = Array.from({ length: RAYS * 2 }, (_, i) => {
  const turn = (i * Math.PI) / RAYS;
  const far = i % 2 ? 80 : 100;
  return `${(Math.cos(turn) * far).toFixed(1)} ${(Math.sin(turn) * far).toFixed(1)}`;
}).join('L');

/** A yellow star behind something that went right. */
export function Burst({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <path
      transform={`translate(${String(x)} ${String(y)}) scale(${String(r / 100)})`}
      d={`M${star}Z`}
      fill={colour.sun}
      stroke={colour.white}
      stroke-width={7}
      stroke-linejoin="round"
    />
  );
}
