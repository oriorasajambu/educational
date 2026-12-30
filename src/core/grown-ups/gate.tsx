import { useEffect, useState } from 'preact/hooks';
import { icons } from '../drawing/icons';
import { useSaying, useSpeech } from '../speech';
import { Button, Heading, Page, useText } from './parts';

interface Props {
  onOpen: () => void;
  onBack: () => void;
  random?: () => number;
}

/** From 13 × 6 to 19 × 9: a grown-up can work it out, and a child of 8 can't yet. */
const makeSum = (random: () => number) => ({
  a: 13 + Math.floor(random() * 7),
  b: 6 + Math.floor(random() * 4),
});
const LONGEST = 3;

/** A sum in front of the grown-ups page. The voice asks the child to fetch someone. */
export function Gate({ onOpen, onBack, random = Math.random }: Props) {
  const { words } = useSpeech();
  const text = useText();
  const { caption } = useSaying('phrase.fetch-grown-up');
  const [sum, setSum] = useState(() => makeSum(random));
  const [typed, setTyped] = useState('');
  const [wrong, setWrong] = useState(false);

  const type = (digit: string) => {
    setWrong(false);
    setTyped((before) => (before + digit).slice(0, LONGEST));
  };
  const erase = () => {
    setTyped((before) => before.slice(0, -1));
  };
  const check = () => {
    if (Number(typed) === sum.a * sum.b) {
      onOpen();
      return;
    }
    // Another sum each time, so trying every number leads nowhere.
    setSum(makeSum(random));
    setTyped('');
    setWrong(true);
  };

  useEffect(() => {
    const onKey = ({ key, target }: KeyboardEvent) => {
      if (/^\d$/.test(key)) type(key);
      else if (key === 'Backspace') erase();
      else if (key === 'Enter' && !(target instanceof HTMLButtonElement)) check();
    };
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('keydown', onKey);
    };
  });

  return (
    <Page>
      <div class="flex min-h-full flex-col bg-foam landscape:flex-row">
        <div class="flex flex-col items-center justify-center gap-4 p-4 text-center landscape:flex-1">
          <Heading>{caption}</Heading>
          <svg viewBox="0 0 100 100" class="w-[5em] landscape:w-[8em]" aria-hidden="true">
            {icons['grown-up']}
          </svg>
          <Button onPress={onBack}>{words('label.home')}</Button>
        </div>
        <div class="flex flex-1 flex-col items-center justify-center gap-1 bg-white p-3">
          <p class="font-title text-[1.7em]/[1.1] font-extrabold">
            {`${text('sum')} ${String(sum.a)} × ${String(sum.b)}?`}
          </p>
          <output class="min-h-[1.4em] min-w-[4em] border-b-[0.1em] border-ink text-center text-[1.6em]/[1.3] font-bold">
            {typed}
          </output>
          <p role="status" class="min-h-[1.4em] text-danger">
            {wrong ? text('wrong') : ''}
          </p>
          <div class="grid w-full max-w-[17em] grid-cols-3 gap-[0.4em]">
            {Array.from('123456789', (digit) => (
              <Button
                key={digit}
                class="bg-white"
                onPress={() => {
                  type(digit);
                }}
              >
                {digit}
              </Button>
            ))}
            <Button onPress={erase}>{text('erase')}</Button>
            <Button
              class="bg-white"
              onPress={() => {
                type('0');
              }}
            >
              0
            </Button>
            <Button tone="go" onPress={check}>
              {text('enter')}
            </Button>
          </div>
        </div>
      </div>
    </Page>
  );
}
