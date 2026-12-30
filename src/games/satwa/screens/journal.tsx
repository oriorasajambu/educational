import { useState } from 'preact/hooks';
import { Caption, EarButton, HomeButton, Press } from '../../../core/drawing/buttons';
import type { Explorer } from '../../../core/explorers';
import { useSaying, useSpeech } from '../../../core/speech';
import { useStage, type Kind } from '../../../core/stage';
import { colour, outline } from '../../../core/theme';
import facts from '../generated/facts.json';
import { AnimalPage } from './page';
import { Picture } from './picture';

interface Props {
  /** The animals this child has found and fed. */
  found: ReadonlySet<string>;
  explorer: Explorer;
  onHome: () => void;
}

/** The journal, and any page that the child opens in it. */
export function Journal({ found, explorer, onHome }: Props) {
  const { words } = useSpeech();
  const [open, setOpen] = useState<string | null>(null);
  if (open === null) return <Overview {...{ found, explorer, onHome }} onOpen={setOpen} />;
  return (
    <AnimalPage
      animal={open}
      explorer={explorer}
      onHome={onHome}
      next={{
        icon: 'book',
        label: words('label.journal'),
        go: () => {
          setOpen(null);
        },
      }}
    />
  );
}

/** The room for the pages: from the sides, from the top and from the bottom. */
const LAYOUT: Record<Kind, { side: number; top: number; bottom: number; gap: number }> = {
  phone: { side: 100, top: 82, bottom: 14, gap: 9 },
  tablet: { side: 170, top: 180, bottom: 60, gap: 18 },
  panel: { side: 320, top: 480, bottom: 50, gap: 20 },
};
const PER_ROW = 5;
/** The colour of the sky in each habitat. */
const SKY: Record<string, string> = {
  'hutan-hujan': '#bfe6cf',
  'rawa-sungai': '#cdeef0',
  sabana: '#fdeab8',
};

function Overview({ found, explorer, onHome, onOpen }: Props & { onOpen: (id: string) => void }) {
  const { kind, w, h } = useStage();
  const { words } = useSpeech();
  const { caption, repeat } = useSaying('phrase.journal');
  const { side, top, bottom, gap } = LAYOUT[kind];

  const { animals } = facts;
  const rows = Math.ceil(animals.length / PER_ROW);
  const perRow = Math.ceil(animals.length / rows);
  const room = { w: w - 2 * side, h: h - top - bottom };
  const pageW = (room.w - (perRow - 1) * gap) / perRow;
  const pageH = Math.min((room.h - (rows - 1) * gap) / rows, pageW * 1.25);
  const y0 = top + (room.h - rows * pageH - (rows - 1) * gap) / 2;
  const picture = Math.min(pageW, pageH) * 0.86;

  return (
    <>
      <rect width={w} height={h} fill={colour.deep} />
      <rect
        x={side - gap * 1.5}
        y={y0 - gap * 1.5}
        width={room.w + gap * 3}
        height={rows * pageH + (rows - 1) * gap + gap * 3}
        rx={gap * 2}
        fill="#0a4a5f"
      />
      {animals.map(({ id, habitat }, i) => {
        const x = side + (i % perRow) * (pageW + gap);
        const y = y0 + Math.floor(i / perRow) * (pageH + gap);
        const page = { x, y, width: pageW, height: pageH, rx: gap * 1.3 };
        if (!found.has(id))
          return (
            <g key={id} role="img" aria-label={words('label.not-found')}>
              <rect
                {...page}
                fill="#17657d"
                stroke="#6fb0c0"
                stroke-width={gap * 0.3}
                stroke-dasharray={gap}
              />
              <Paw x={x + pageW / 2} y={y + pageH / 2} size={picture} />
            </g>
          );
        return (
          <Press
            key={id}
            label={words(`animal.${id}.name`)}
            onPress={() => {
              onOpen(id);
            }}
          >
            <rect {...page} fill={SKY[habitat]} {...outline(gap * 0.34)} />
            <Picture
              kind="animals"
              id={id}
              x={x + (pageW - picture) / 2}
              y={y + (pageH - picture) / 2}
              size={picture}
            />
          </Press>
        );
      })}
      <Caption>{caption}</Caption>
      <HomeButton explorer={explorer} onPress={onHome} />
      <EarButton onPress={repeat} />
    </>
  );
}

/** A paw print, for an animal that is still out there. */
const Paw = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g transform={`translate(${String(x)} ${String(y)}) scale(${String(size / 100)})`} fill="#6fb0c0">
    <ellipse cx={-17} cy={-9} rx={7.5} ry={10} />
    <ellipse cy={-18} rx={8} ry={11} />
    <ellipse cx={17} cy={-9} rx={7.5} ry={10} />
    <ellipse cy={13} rx={17} ry={13} />
  </g>
);
