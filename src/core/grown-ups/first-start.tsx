import type { ComponentChildren } from 'preact';
import type { Locale } from '../locale';
import { Button, Heading, LanguagePicker, Page, useText } from './parts';
import { Privacy } from './privacy';

interface Props {
  /** The name of the game, and a picture of it. */
  title: string;
  picture: ComponentChildren;
  locale: Locale;
  onLocale: (locale: Locale) => void;
  onAgree: () => void;
}

/** Before the first game a grown-up picks the language, reads what the game does, and agrees. */
export function FirstStart({ title, picture, locale, onLocale, onAgree }: Props) {
  const text = useText();
  return (
    <Page>
      <div class="flex min-h-full flex-col landscape:flex-row">
        <div class="flex flex-col justify-center gap-4 bg-sea p-5 landscape:w-2/5">
          <p class="font-title text-[1.9em]/none font-extrabold text-balance">{title}</p>
          <div class="flex justify-center">{picture}</div>
          <LanguagePicker locale={locale} onChange={onLocale} />
        </div>
        <div class="my-auto flex-1 space-y-3 px-6 py-5">
          <Heading>{text('title')}</Heading>
          <p>{text('lead')}</p>
          <Privacy />
          <Button tone="go" onPress={onAgree}>
            {text('agree')}
          </Button>
        </div>
      </div>
    </Page>
  );
}
