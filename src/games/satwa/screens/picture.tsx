import { pictureOf } from '../load';

interface Props {
  kind: Parameters<typeof pictureOf>[0];
  id: string;
  x: number;
  y: number;
  size: number;
}

/**
 * The picture of an animal, in a square. It has no name for a screen reader, because the full name
 * can give the island away. The question says what it shows.
 */
export function Picture({ kind, id, ...square }: Props) {
  const { x, y, size } = square;
  return (
    <image
      href={pictureOf(kind, id)}
      x={x}
      y={y}
      width={size}
      height={size}
      aria-hidden="true"
      class="pointer-events-none"
    />
  );
}
