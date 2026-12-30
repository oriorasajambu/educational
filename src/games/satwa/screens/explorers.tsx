import type { ComponentChildren } from 'preact';
import { BadgePicture } from '../../../core/drawing/badges';
import { Caption, EarButton, Press } from '../../../core/drawing/buttons';
import { icons } from '../../../core/drawing/icons';
import { Words } from '../../../core/drawing/words';
import { guest, MOST_EXPLORERS, type Explorer } from '../../../core/explorers';
import type { Locale } from '../../../core/locale';
import { useSaying, useSpeech } from '../../../core/speech';
import { useStage, type Kind } from '../../../core/stage';
import { colour, outline } from '../../../core/theme';
import { Beach } from './scenery';

interface Props {
  explorers: readonly Explorer[];
  locale: Locale;
  onChoose: (explorer: Explorer) => void;
  onNew: () => void;
}

/** One row of cards while there are up to four, then two rows of smaller ones. */
const LAYOUT: Record<
  Kind,
  { middle: number; one: number; two: number; gap: number; edge: number }
> = {
  phone: { middle: 0.63, one: 150, two: 102, gap: 16, edge: 10 },
  tablet: { middle: 0.58, one: 250, two: 200, gap: 28, edge: 30 },
  panel: { middle: 0.74, one: 330, two: 215, gap: 30, edge: 40 },
};
const PER_ROW = 4;
const CARD_HEIGHT = 1.24;

export function Explorers({ explorers, locale, onChoose, onNew }: Props) {
  const { kind, w, h } = useStage();
  const { words } = useSpeech();
  const { caption, repeat } = useSaying('phrase.who');

  const cards = [
    ...explorers.map((explorer) => ({
      key: explorer.id,
      name: words(`label.badge-${explorer.badge}`),
      label: `${words(`label.badge-${explorer.badge}`)}, ${words(`label.colour-${explorer.colour}`)}`,
      picture: <BadgePicture x={13} y={12} size={74} {...explorer} />,
      choose: () => {
        onChoose(explorer);
      },
    })),
    ...(explorers.length < MOST_EXPLORERS
      ? [{ key: 'new', name: words('label.new-explorer'), picture: <NewPicture />, choose: onNew }]
      : []),
    {
      key: 'guest',
      name: words('label.guest'),
      picture: <Hat />,
      choose: () => {
        onChoose(guest(locale));
      },
    },
  ];

  const { middle, one, two, gap, edge } = LAYOUT[kind];
  const rows = cards.length > PER_ROW ? 2 : 1;
  const perRow = Math.ceil(cards.length / rows);
  const size = Math.min(rows > 1 ? two : one, (w - 2 * edge - (perRow - 1) * gap) / perRow);
  const cardHeight = size * CARD_HEIGHT;
  const height = rows * cardHeight + (rows - 1) * gap;
  const top = Math.min(h * middle - height / 2, h - edge - height);
  const spot = (i: number) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, cards.length - row * perRow);
    const left = (w - inRow * size - (inRow - 1) * gap) / 2;
    return { x: left + (i % perRow) * (size + gap), y: top + row * (cardHeight + gap) };
  };

  return (
    <>
      <Beach />
      <Caption>{caption}</Caption>
      {cards.map(({ key, name, picture, choose, ...card }, i) => (
        <Card
          key={key}
          {...spot(i)}
          size={size}
          name={name}
          label={'label' in card ? card.label : name}
          onPress={choose}
        >
          {picture}
        </Card>
      ))}
      <EarButton onPress={repeat} />
    </>
  );
}

interface CardProps {
  x: number;
  y: number;
  size: number;
  name: string;
  label: string;
  onPress: () => void;
  children: ComponentChildren;
}

function Card({ x, y, size, name, label, onPress, children }: CardProps) {
  return (
    <Press label={label} onPress={onPress}>
      <g transform={`translate(${String(x)} ${String(y)}) scale(${String(size / 100)})`}>
        <rect y={4} width={100} height={124} rx={16} fill={colour.ink} />
        <rect width={100} height={124} rx={16} fill={colour.white} {...outline(2.8)} />
        {children}
        <Words x={4} y={93} w={92} h={26} size={17}>
          {name}
        </Words>
      </g>
    </Press>
  );
}

function NewPicture() {
  return (
    <>
      <circle cx={50} cy={49} r={36} fill={colour.foam} {...outline(3.5)} stroke-dasharray="8 7" />
      <g transform="translate(26 25) scale(0.48)">{icons.plus}</g>
    </>
  );
}

function Hat() {
  return (
    <>
      <path d="M12 68H88" fill="none" {...outline(10)} />
      <path d="M26 64Q28 24 50 26Q72 24 74 64Z" fill={colour.sand} {...outline(3.5)} />
      <path d="M26 56H74" stroke={colour.coral} stroke-width={8} />
    </>
  );
}
