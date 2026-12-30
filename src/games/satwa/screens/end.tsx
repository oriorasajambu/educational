import { Caption, EarButton, HomeButton, RoundButton } from '../../../core/drawing/buttons';
import type { Explorer } from '../../../core/explorers';
import { useSaying, useSpeech } from '../../../core/speech';
import { useStage, type Kind } from '../../../core/stage';
import { colour } from '../../../core/theme';
import { Picture } from './picture';
import { Beach } from './scenery';

interface Props {
  animals: readonly string[];
  explorer: Explorer;
  onJournal: () => void;
  onAgain: () => void;
  onHome: () => void;
}

interface Button {
  right: number;
  bottom: number;
  size: number;
}
/** The animals stand from `left` to `right`. Buttons are measured from the bottom right corner. */
const LAYOUT: Record<
  Kind,
  { left: number; right: number; bottom: number; size: number; book: Button; again: Button }
> = {
  phone: {
    ...{ left: 24, right: 316, bottom: 40, size: 190 },
    book: { right: 180, bottom: 78, size: 112 },
    again: { right: 18, bottom: 70, size: 136 },
  },
  tablet: {
    ...{ left: 50, right: 460, bottom: 120, size: 330 },
    book: { right: 260, bottom: 90, size: 180 },
    again: { right: 30, bottom: 80, size: 210 },
  },
  panel: {
    ...{ left: 230, right: 660, bottom: 110, size: 480 },
    book: { right: 350, bottom: 80, size: 240 },
    again: { right: 50, bottom: 65, size: 270 },
  },
};

/** The end of an expedition: everyone together on the beach, and two ways to go on. */
export function End({ animals, explorer, onJournal, onAgain, onHome }: Props) {
  const { kind, w, h } = useStage();
  const { words } = useSpeech();
  const { caption, repeat } = useSaying('phrase.end');
  const { left, right, bottom, size, book, again } = LAYOUT[kind];
  const room = w - left - right;
  const width = Math.min(size, room / (1 + (animals.length - 1) * 0.6));
  const step = animals.length > 1 ? (room - width) / (animals.length - 1) : 0;
  const place = (button: Button) => ({
    x: w - button.right - button.size,
    y: h - button.bottom - button.size,
    size: button.size,
  });
  return (
    <>
      <Beach />
      {animals.map((id, i) => (
        <g key={id} class="happy">
          <Picture
            kind="animals"
            id={id}
            x={left + i * step}
            y={h - bottom - width - (i % 2) * width * 0.06}
            size={width}
          />
        </g>
      ))}
      <RoundButton
        {...place(book)}
        icon="book"
        fill={colour.foam}
        label={words('label.journal')}
        onPress={onJournal}
      />
      <RoundButton
        {...place(again)}
        icon="boat"
        fill={colour.sun}
        label={words('label.start')}
        onPress={onAgain}
      />
      <Caption>{caption}</Caption>
      <HomeButton explorer={explorer} onPress={onHome} />
      <EarButton onPress={repeat} />
    </>
  );
}
