import { useState } from 'preact/hooks';
import { BadgePicture } from '../../../core/drawing/badges';
import { BackButton, Caption, EarButton, Press, RoundButton } from '../../../core/drawing/buttons';
import { BADGE_COLOURS, BADGES, COLOURS, freeLook, type Explorer } from '../../../core/explorers';
import { useSaying, useSpeech } from '../../../core/speech';
import { useStage, type Kind } from '../../../core/stage';
import { colour, outline } from '../../../core/theme';
import { Beach } from './scenery';

type Look = Pick<Explorer, 'badge' | 'colour'>;
interface Props {
  explorers: readonly Explorer[];
  onDone: (look: Look) => void;
  onBack: () => void;
}

/** Eight badges, six colours and the button to go on, side by side and centred as one block. */
const LAYOUT: Record<Kind, { top: number; badge: number; dot: number; go: number; gap: number }> = {
  phone: { top: 92, badge: 82, dot: 76, go: 94, gap: 10 },
  tablet: { top: 240, badge: 150, dot: 118, go: 150, gap: 20 },
  panel: { top: 570, badge: 180, dot: 130, go: 200, gap: 26 },
};

/** How much wider the gap between two groups is than the one inside a group. */
const BETWEEN = 2.6;

export function NewExplorer({ explorers, onDone, onBack }: Props) {
  const { kind, w } = useStage();
  const { words } = useSpeech();
  const { caption, repeat } = useSaying('phrase.pick-badge');
  const [look, setLook] = useState<Look>(() =>
    freeLook(explorers, {
      badge: BADGES.find((badge) => !explorers.some((other) => other.badge === badge)) ?? 'leaf',
      colour: COLOURS[explorers.length % COLOURS.length] ?? 'blue',
    }),
  );

  const { top, badge: size, dot, go, gap: rowGap } = LAYOUT[kind];
  // On a narrow phone the gaps shrink, and the buttons keep their size.
  const spare = w - 4 * size - 2 * dot - go;
  const gap = Math.min(rowGap, spare / (4 + 2 * BETWEEN + 2));
  const between = gap * BETWEEN;
  const badgesWidth = 4 * size + 3 * gap;
  const dotsWidth = 2 * dot + gap;
  const left = (w - badgesWidth - dotsWidth - go - 2 * between) / 2;
  const dotsLeft = left + badgesWidth + between;
  const goLeft = dotsLeft + dotsWidth + between;
  const middle = top + (3 * dot + 2 * rowGap * 0.8) / 2;

  return (
    <>
      <Beach />
      <Caption>{caption}</Caption>
      {BADGES.map((badge, i) => {
        const x = left + (i % 4) * (size + gap);
        const y = top + Math.floor(i / 4) * (size + rowGap * 2.2);
        const picked = badge === look.badge;
        return (
          <Press
            key={badge}
            label={words(`label.badge-${badge}`)}
            pressed={picked}
            onPress={() => {
              setLook(freeLook(explorers, { ...look, badge }));
            }}
          >
            {picked && (
              <circle
                cx={x + size / 2}
                cy={y + size / 2}
                r={size * 0.57}
                fill={colour.white}
                {...outline(size * 0.05)}
              />
            )}
            <BadgePicture
              x={x}
              y={y}
              size={size}
              badge={badge}
              colour={picked ? look.colour : null}
            />
          </Press>
        );
      })}
      {COLOURS.map((name, i) => {
        const x = dotsLeft + (i % 2) * (dot + gap);
        const y = top + Math.floor(i / 2) * (dot + rowGap * 0.8);
        const taken = freeLook(explorers, { ...look, colour: name }).colour !== name;
        if (taken) return null;
        return (
          <Press
            key={name}
            label={words(`label.colour-${name}`)}
            pressed={name === look.colour}
            onPress={() => {
              setLook({ ...look, colour: name });
            }}
          >
            <g transform={`translate(${String(x)} ${String(y)}) scale(${String(dot / 100)})`}>
              <circle cx={50} cy={50} r={46} fill={BADGE_COLOURS[name]} {...outline(6)} />
              {name === look.colour && (
                <path
                  d="M30 52L44 66L70 36"
                  fill="none"
                  stroke={colour.white}
                  stroke-width={11}
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              )}
            </g>
          </Press>
        );
      })}
      <RoundButton
        x={goLeft}
        y={middle - go / 2}
        size={go}
        icon="next"
        fill={colour.sun}
        label={words('label.use-badge')}
        onPress={() => {
          onDone(look);
        }}
      />
      <BackButton onPress={onBack} />
      <EarButton onPress={repeat} />
    </>
  );
}
