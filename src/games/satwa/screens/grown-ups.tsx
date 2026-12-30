import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { BadgePicture } from '../../../core/drawing/badges';
import { isGuest, type Explorer } from '../../../core/explorers';
import { Delete } from '../../../core/grown-ups/delete';
import {
  Button,
  Heading,
  LanguagePicker,
  Page,
  Switch,
  useText,
} from '../../../core/grown-ups/parts';
import { Privacy } from '../../../core/grown-ups/privacy';
import type { Settings } from '../../../core/settings';
import { useSpeech } from '../../../core/speech';
import type { Storage } from '../../../core/storage';
import type { About } from '../content';
import type { Answer } from '../engine/history';
import { progressOf } from '../engine/progress';
import facts from '../generated/facts.json';
import { animalOf, loadAbout, pictureOf } from '../load';

interface Props {
  storage: Storage<Answer>;
  settings: Settings;
  explorer: Explorer;
  onSettings: (settings: Settings) => void;
  onBack: () => void;
  onDeleteExplorer: () => void;
  onDeleteAll: () => void;
}

const REPOSITORY = 'https://github.com/oriorasajambu/educational';

/** Progress, settings and everything a parent or teacher may want to know. It is behind the sum. */
export function GrownUpsPage({ storage, settings, explorer, onSettings, onBack, ...on }: Props) {
  const { words, locale } = useSpeech();
  const text = useText();
  const guest = isGuest(explorer);
  return (
    <Page>
      <div class="mx-auto max-w-[62em] px-6 py-5">
        <header class="mb-4 flex flex-wrap items-center gap-3">
          <svg viewBox="0 0 100 100" class="w-[3em]" aria-hidden="true">
            <BadgePicture x={0} y={0} size={100} {...explorer} />
          </svg>
          <div class="flex-1">
            <Heading>{text('page')}</Heading>
          </div>
          <Button onPress={onBack}>{words('label.home')}</Button>
        </header>
        {!storage.isSaving() && <Notice>{text('not-saving')}</Notice>}
        {guest && <Notice>{text('guest')}</Notice>}

        <div class="grid gap-x-10 gap-y-7 landscape:grid-cols-2">
          <Progress answers={storage.answersOf(explorer)} />
          <div class="space-y-7">
            <Section title={text('settings')}>
              <p class="font-bold">{text('language')}</p>
              <LanguagePicker
                locale={locale}
                onChange={(chosen) => {
                  onSettings({ ...settings, locale: chosen });
                }}
              />
              <Switch
                on={settings.sound}
                onChange={(sound) => {
                  onSettings({ ...settings, sound });
                }}
              >
                {text('sound')}
              </Switch>
              <Switch
                on={settings.captions}
                onChange={(captions) => {
                  onSettings({ ...settings, captions });
                }}
              >
                {text('captions')}
              </Switch>
            </Section>
            <Section title={text('keep')}>
              <p>{text('keep-text')}</p>
              <div class="flex flex-col gap-2">
                {!guest && <Delete line="delete-one" onDelete={on.onDeleteExplorer} />}
                <Delete line="delete-all" onDelete={on.onDeleteAll} />
              </div>
            </Section>
          </div>
        </div>
        <AboutTheGame />
      </div>
    </Page>
  );
}

const Notice = ({ children }: { children: string }) => (
  <p class="mb-4 rounded-[0.8em] border-[0.14em] border-ink bg-sand px-4 py-2">{children}</p>
);

const Section = ({ title, children }: { title: string; children: ComponentChildren }) => (
  <section class="space-y-3">
    <h3 class="font-title text-[1.25em]/[1.2] font-extrabold">{title}</h3>
    {children}
  </section>
);

function Progress({ answers }: { answers: readonly Answer[] }) {
  const { words } = useSpeech();
  const text = useText();
  const { goals, animals } = progressOf(answers, facts);
  return (
    <div class="space-y-7">
      <Section title={text('learned')}>
        <dl class="space-y-2">
          {goals.map(({ id, done, all }) => (
            <div key={id}>
              <div class="flex justify-between gap-3">
                <dt>{text(id)}</dt>
                <dd class="font-bold whitespace-nowrap">{`${String(done)} / ${String(all)}`}</dd>
              </div>
              <svg
                viewBox="0 0 100 3"
                preserveAspectRatio="none"
                class="h-[0.6em] w-full"
                aria-hidden="true"
              >
                <rect width={100} height={3} fill="var(--color-foam)" />
                <rect width={(100 * done) / all} height={3} fill="var(--color-deep)" />
              </svg>
            </div>
          ))}
        </dl>
      </Section>
      <Section title={text('animals')}>
        <ul class="space-y-2">
          {animals.map(({ id, progress }) => (
            <li key={id} class="flex items-center gap-3 leading-tight">
              <img src={pictureOf('animals', id)} alt="" class="size-[3em]" />
              <span>
                <b>{words(`animal.${id}.name`)}</b>
                <br />
                {text(progress)}
              </span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

function AboutTheGame() {
  const { words, locale } = useSpeech();
  const text = useText();
  const about = useAbout();
  return (
    <div class="mt-7">
      <Section title={text('about')}>
        <Fold title={text('privacy')}>
          <Privacy />
        </Fold>
        <Fold title={text('facts')}>
          {about &&
            facts.animals.map(({ id }) => (
              <div key={id}>
                <h4 class="font-bold">{words(`animal.${id}.name`)}</h4>
                <p class="italic" lang="la">
                  {animalOf(id).scientificName}
                </p>
                <p>{about[id]?.note?.[locale]}</p>
                <ul class="list-disc pl-5">
                  {about[id]?.sources.map(({ url, title, publisher }) => (
                    <li key={url}>
                      <Out to={url}>{`${title}, ${publisher}`}</Out>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </Fold>
        <Fold title={text('makers')}>
          <p>{text('makers-code')}</p>
          <p>{text('makers-map')}</p>
          <p>
            <Out to={REPOSITORY}>{text('makers-link')}</Out>
          </p>
        </Fold>
      </Section>
    </div>
  );
}

const Fold = ({ title, children }: { title: string; children: ComponentChildren }) => (
  <details class="rounded-[0.8em] border-[0.14em] border-ink bg-white">
    <summary class="flex min-h-[max(44px,2.6em)] cursor-pointer items-center rounded-[0.7em] bg-foam px-4 font-bold">
      {title}
    </summary>
    <div class="space-y-3 p-4">{children}</div>
  </details>
);

/** The only links to other sites in the game. */
const Out = ({ to, children }: { to: string; children: string }) => (
  <a href={to} target="_blank" rel="noopener noreferrer" class="text-deep underline">
    {children}
  </a>
);

/** Only a few grown-ups read this, so it is fetched when the page opens. */
function useAbout(): About | null {
  const [about, setAbout] = useState<About | null>(null);
  useEffect(() => {
    let wanted = true;
    void loadAbout().then((loaded) => {
      if (wanted) setAbout(loaded);
    });
    return () => {
      wanted = false;
    };
  }, []);
  return about;
}
