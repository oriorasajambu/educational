import { useStage } from '../../../core/stage';
import { colour, outline } from '../../../core/theme';

const wavePath = (x: number, y: number, w: number) =>
  `M${String(x)} ${String(y)}q${String(w / 4)} ${String(-w / 5)} ${String(w / 2)} 0t${String(w / 2)} 0`;

export function Wave({
  x,
  y,
  w,
  stroke = '#a5dce6',
}: {
  x: number;
  y: number;
  w: number;
  stroke?: string;
}) {
  return (
    <path
      d={wavePath(x, y, w)}
      fill="none"
      stroke={stroke}
      stroke-width={w * 0.09}
      stroke-linecap="round"
    />
  );
}

/** The beach behind base camp. Drawn in a box of 100 by 100 and stretched over the screen. */
export function Beach() {
  const { w, h } = useStage();
  return (
    <>
      <rect width={w} height={h} fill="#8fd6e3" />
      <circle cx={w * 0.84} cy={h * 0.24} r={h * 0.12} fill="#fff0b3" />
      <g transform={`scale(${String(w / 100)} ${String(h / 100)})`}>
        <path d="M0 56Q14 22 30 50Q44 30 60 56Z" fill="#6fb99a" />
        <rect y={54} width={100} height={20} fill={colour.sea} />
      </g>
      {[0.45, 0.6, 0.72, 0.9].map((x, i) => (
        <Wave key={x} x={w * x} y={h * (0.6 + (i % 2) * 0.05)} w={h * 0.11} />
      ))}
      <g transform={`scale(${String(w / 100)} ${String(h / 100)})`}>
        <path d="M0 68Q30 60 55 72T100 76V100H0Z" fill={colour.sand} />
        <path d="M0 88Q40 80 100 92V100H0Z" fill="#ecc877" />
      </g>
    </>
  );
}

/** A palm of 100 high, standing on 0,0. */
export function Palm() {
  const trunk = 'M0 0Q10 -50 2 -100';
  return (
    <>
      <path d={trunk} fill="none" {...outline(13)} />
      <path d={trunk} fill="none" stroke={colour.bark} stroke-width={7.5} />
      {[-170, -125, -55, -10, 30, 150].map((turn) => (
        <path
          key={turn}
          transform={`translate(2 -100) rotate(${String(turn)})`}
          d="M0 0Q28 -20 56 4Q26 10 0 0Z"
          fill={colour.leaf}
          {...outline(2.4)}
        />
      ))}
    </>
  );
}

/** A tent of 100 wide, standing on 0,0. */
export function Tent() {
  return (
    <>
      <path d="M0 0L50 -72L100 0Z" fill={colour.coral} />
      <path d="M50 -72L100 0H74Z" fill="#c74c2c" />
      <path d="M50 -72L66 0H32Z" fill={colour.ink} />
      <path d="M0 0L50 -72L100 0Z" fill="none" {...outline(2.6)} />
    </>
  );
}
