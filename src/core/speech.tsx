import { createContext, type ComponentChildren } from 'preact';
import { useCallback, useContext, useEffect, useMemo, useRef } from 'preact/hooks';
import type { Locale } from './locale';
import type { Voice } from './voice';

interface Speech {
  locale: Locale;
  /** The words of a line, or of a label on a button. */
  words: (line: string) => string;
  voice: Voice;
  /** Whether captions show. Screen readers get the words either way. */
  captions: boolean;
  /** While hushed nothing is said. Afterwards the screen says its line again. */
  hushed: boolean;
}
const SpeechContext = createContext<Speech | null>(null);

interface Props {
  locale: Locale;
  lines: Readonly<Record<string, string>>;
  voice: Voice;
  captions: boolean;
  hushed?: boolean;
  children: ComponentChildren;
}

export function SpeechProvider({
  locale,
  lines,
  voice,
  captions,
  hushed = false,
  children,
}: Props) {
  const speech = useMemo<Speech>(
    () => ({
      locale,
      voice,
      captions,
      hushed,
      words: (line) => {
        const words = lines[line];
        if (words === undefined) throw new Error(`There is no line called ${line}`);
        return words;
      },
    }),
    [locale, lines, voice, captions, hushed],
  );
  return <SpeechContext.Provider value={speech}>{children}</SpeechContext.Provider>;
}

export function useSpeech(): Speech {
  const speech = useContext(SpeechContext);
  if (!speech) throw new Error('useSpeech needs a SpeechProvider around it');
  return speech;
}

/** Says these lines when they change, and gives the caption and a way to repeat them. */
export function useSaying(...lines: string[]) {
  const { voice, words, hushed } = useSpeech();
  const stopRef = useRef<(() => void) | null>(null);
  const key = lines.join(' ');
  const repeat = useCallback(() => {
    stopRef.current = voice.say(key.split(' '));
  }, [voice, key]);

  useEffect(() => {
    if (hushed) return;
    repeat();
    return () => {
      stopRef.current?.();
    };
  }, [repeat, hushed]);

  return { caption: lines.map(words).join(' '), repeat };
}

/** About 10 seconds after a line of a few seconds has ended. */
const QUIET = 13_000;

/** Repeats a question once when a child does nothing for a while, and then waits quietly. */
export function useReminder(question: string | null, repeat: () => void) {
  const { hushed } = useSpeech();
  useEffect(() => {
    if (question === null || hushed) return;
    const stopListening = new AbortController();
    const remind = () => {
      stopListening.abort();
      repeat();
    };
    let timer = setTimeout(remind, QUIET);
    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(remind, QUIET);
    };
    const options = { capture: true, signal: stopListening.signal };
    addEventListener('pointerdown', wait, options);
    addEventListener('keydown', wait, options);
    return () => {
      clearTimeout(timer);
      stopListening.abort();
    };
  }, [question, repeat, hushed]);
}
