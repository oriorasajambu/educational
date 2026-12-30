import { createContext, type ComponentChildren } from 'preact';
import { useCallback, useContext, useEffect, useMemo } from 'preact/hooks';
import type { Voice } from './voice';

interface Speech {
  /** The words of a line, or of a label on a button. */
  words: (line: string) => string;
  voice: Voice;
  /** Whether captions show. Screen readers get the words either way. */
  captions: boolean;
}
const SpeechContext = createContext<Speech | null>(null);

interface Props {
  lines: Readonly<Record<string, string>>;
  voice: Voice;
  captions: boolean;
  children: ComponentChildren;
}

export function SpeechProvider({ lines, voice, captions, children }: Props) {
  const speech = useMemo<Speech>(
    () => ({
      voice,
      captions,
      words: (line) => {
        const words = lines[line];
        if (words === undefined) throw new Error(`There is no line called ${line}`);
        return words;
      },
    }),
    [lines, voice, captions],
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
  const { voice, words } = useSpeech();
  const key = lines.join(' ');
  const repeat = useCallback(() => {
    voice.say(key.split(' '));
  }, [voice, key]);

  useEffect(() => {
    repeat();
    return voice.stop;
  }, [voice, repeat]);

  return { caption: lines.map(words).join(' '), repeat };
}
