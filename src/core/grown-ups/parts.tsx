import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { LOCALES, type Locale } from '../locale';
import { useSpeech } from '../speech';

/** The text of a page for grown-ups. */
export function useText() {
  const { words } = useSpeech();
  return (line: string) => words(`grown-ups.${line}`);
}

/**
 * A page for grown-ups. Unlike the game it is ordinary text, which scrolls and works sideways and
 * upright. Its heading gets the focus, so a screen reader starts there.
 */
export function Page({ children }: { children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector('h2')?.focus({ preventScroll: true });
  }, []);
  return (
    <div ref={ref} class="grown-ups fixed inset-0 overflow-y-auto bg-white text-ink">
      {children}
    </div>
  );
}

export const Heading = ({ children }: { children: string }) => (
  <h2 tabIndex={-1} class="font-title text-[1.75em]/[1.1] font-extrabold outline-none">
    {children}
  </h2>
);

const TONES = {
  go: 'border-ink bg-sun shadow-[0_0.2em_0_var(--color-ink)]',
  quiet: 'border-ink bg-foam',
  danger: 'border-danger bg-white text-danger',
};

interface ButtonProps {
  tone?: keyof typeof TONES;
  class?: string;
  onPress: () => void;
  children: ComponentChildren;
}

export function Button({ tone = 'quiet', class: more = '', onPress, children }: ButtonProps) {
  return (
    <button
      type="button"
      class={`min-h-[max(44px,2.6em)] rounded-[0.8em] border-[0.14em] px-4 py-1.5 font-bold ${TONES[tone]} ${more}`}
      onClick={onPress}
    >
      {children}
    </button>
  );
}

interface SwitchProps {
  on: boolean;
  onChange: (on: boolean) => void;
  children: string;
}

export function Switch({ on, onChange, children }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      class="flex min-h-[max(44px,2.6em)] w-full items-center justify-between rounded-[0.8em] border-[0.14em] border-ink bg-white px-4 py-1.5 font-bold"
      onClick={() => {
        onChange(!on);
      }}
    >
      {children}
      <span
        class={`flex h-[1.6em] w-[3em] rounded-full p-[0.2em] ${on ? 'justify-end bg-forest' : 'bg-muted'}`}
      >
        <span class="h-full w-[1.2em] rounded-full bg-white" />
      </span>
    </button>
  );
}

/** Each language by its own name, so a grown-up who reads only one of them finds it. */
const NAMES: Record<Locale, string> = { id: 'Bahasa Indonesia', en: 'English' };

interface LanguagePickerProps {
  locale: Locale;
  onChange: (locale: Locale) => void;
}

export function LanguagePicker({ locale, onChange }: LanguagePickerProps) {
  const text = useText();
  return (
    <div role="group" aria-label={text('language')} class="flex flex-wrap gap-2">
      {LOCALES.map((one) => (
        <button
          key={one}
          type="button"
          lang={one}
          aria-pressed={one === locale}
          class="min-h-[max(44px,2.6em)] flex-1 rounded-[0.8em] border-[0.14em] border-ink bg-white px-3 py-1.5 font-bold aria-pressed:bg-deep aria-pressed:text-white"
          onClick={() => {
            onChange(one);
          }}
        >
          {NAMES[one]}
        </button>
      ))}
    </div>
  );
}
