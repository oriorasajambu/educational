import pictures from '../generated/pictures.json';

type Kind = keyof typeof pictures;

interface Props {
  kind: Kind;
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
  const files: Record<string, string> = pictures[kind];
  const { x, y, size } = square;
  return (
    <image
      href={`${import.meta.env.BASE_URL}art/${kind}/${files[id] ?? ''}`}
      x={x}
      y={y}
      width={size}
      height={size}
      aria-hidden="true"
      class="pointer-events-none"
    />
  );
}
