import { colour, outline } from '../../../core/theme';
import { Words } from '../../../core/drawing/words';
import facts from '../generated/facts.json';
import { outlineOf } from '../map/geography';

interface Props {
  places: readonly string[];
  x: number;
  y: number;
  w: number;
  h: number;
  size: number;
}

/** The islands where an animal lives, side by side, each with its name. */
export function Places({ places, x, y, w, h, size }: Props) {
  const each = w / places.length;
  const picture = Math.min(h, each * 0.4);
  return (
    <>
      {facts.places
        .filter(({ id }) => places.includes(id))
        .map(({ id, sign }, i) => {
          const left = x + i * each;
          return (
            <g key={id}>
              <path
                transform={`translate(${String(left + picture / 2)} ${String(y + h / 2)})`}
                d={outlineOf(id, picture * 0.92)}
                fill={colour.leaf}
                {...outline(size * 0.14)}
              />
              <Words
                x={left + picture * 1.12}
                y={y}
                w={each - picture * 1.3}
                h={h}
                size={size}
                align="start"
              >
                {sign}
              </Words>
            </g>
          );
        })}
    </>
  );
}
