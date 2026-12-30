import { Press } from './drawing/buttons';
import { Words } from './drawing/words';
import { useSaying, useSpeech } from './speech';
import { colour, outline } from './theme';

const W = 360;
const H = 640;

/** Asks for the screen to be turned. It is the only picture for a screen that is held upright. */
export function TurnTheScreen() {
  const { words } = useSpeech();
  const { caption, repeat } = useSaying('phrase.turn');
  return (
    <svg viewBox={`0 0 ${String(W)} ${String(H)}`} class="fixed inset-0 h-full w-full bg-deep">
      <Press label={words('label.repeat')} onPress={repeat}>
        <rect width={W} height={H} fill={colour.deep} />
        <g transform={`translate(${String(W / 2)} ${String(H * 0.42)})`}>
          <path
            d="M-104 -92A126 126 0 0 1 70 -126"
            fill="none"
            stroke={colour.sun}
            stroke-width={13}
            stroke-linecap="round"
          />
          <path
            d="M52 -156L88 -119L40 -100Z"
            fill={colour.sun}
            stroke={colour.sun}
            stroke-width={8}
            stroke-linejoin="round"
          />
          <g class="turning">
            <rect
              x={-44}
              y={-80}
              width={88}
              height={160}
              rx={15}
              fill={colour.white}
              {...outline(8)}
            />
            <rect x={-32} y={-64} width={64} height={122} rx={5} fill={colour.sea} />
            <path
              d="M-20 14C-10 -20 14 -26 22 -4C28 20 4 34 -20 14Z"
              fill={colour.leaf}
              {...outline(4)}
            />
          </g>
        </g>
        <Words x={24} y={H * 0.68} w={W - 48} h={H * 0.16} size={32} fill={colour.white}>
          {caption}
        </Words>
      </Press>
      <foreignObject width={1} height={1}>
        <p class="sr-only" aria-live="polite">
          {caption}
        </p>
      </foreignObject>
    </svg>
  );
}
