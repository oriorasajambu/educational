import { useMemo } from 'preact/hooks';
import { useStage } from '../../../core/stage';
import { colour } from '../../../core/theme';
import { coastAbroad, coastOf, project, type MapLayout, type Point } from '../map/geography';
import facts from '../generated/facts.json';
import { Wave } from './scenery';

const WAVES: Point[] = [
  [91.5, -1],
  [94, -7.6],
  [108, 4.4],
  [112.6, -5.2],
  [121.5, 4.4],
  [126.5, -5.6],
  [132.5, 3.6],
  [138.5, 1.6],
  [131, -10.2],
  [104, -9.8],
  [137, -10.6],
];
const PALE = '#a9dcd4';

/** The sea with every island on it, pale and flat. The islands in play are drawn on top. */
export function Sea({ layout }: { layout: MapLayout }) {
  const { kind, w, h } = useStage();
  const everyCoast = useMemo(
    () => facts.places.map(({ id }) => coastOf(layout, id)).join(''),
    [layout],
  );
  const shore = layout.top - 40;
  return (
    <>
      <rect width={w} height={h} fill={colour.sea} />
      <path
        d={everyCoast}
        fill="#62bfd3"
        stroke="#62bfd3"
        stroke-width={layout.scale * 1.5}
        stroke-linejoin="round"
      />
      {WAVES.map((spot) => {
        const [x, y] = project(layout, spot);
        return <Wave key={spot[0]} x={x} y={y} w={layout.scale * 1.7} />;
      })}
      {kind === 'panel' && (
        <>
          <rect width={w} height={shore} fill={colour.deep} />
          <path
            d={`M0 ${String(shore - 2)}${'q30 -26 60 0t60 0'.repeat(16)}V${String(shore + 20)}H0Z`}
            fill={colour.sea}
          />
        </>
      )}
      <path d={everyCoast} fill={PALE} />
      <path d={useMemo(() => coastAbroad(layout), [layout])} fill={PALE} />
    </>
  );
}
