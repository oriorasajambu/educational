import { EarButton, HomeButton, LiveWords, RoundButton } from '../../../core/drawing/buttons';
import { icons, type Icon } from '../../../core/drawing/icons';
import { Words } from '../../../core/drawing/words';
import type { Explorer } from '../../../core/explorers';
import { LOCALES } from '../../../core/locale';
import { useSaying, useSpeech } from '../../../core/speech';
import { useStage, type Kind } from '../../../core/stage';
import { colour, outline } from '../../../core/theme';
import { animalOf } from '../load';
import { Picture } from './picture';
import { Places } from './places';
import { Scene } from './scene';

interface Props {
  animal: string;
  explorer: Explorer;
  /** What the yellow button leads to: the next animal, or back to the journal. */
  next: { icon: Icon; label: string; go: () => void };
  onHome: () => void;
}

/** The open book: how far it stays from the edges, the size of its words and of its ear buttons. */
const LAYOUT: Record<
  Kind,
  {
    side: number;
    top: number;
    bottom: number;
    words: number;
    ear: number;
    next: { right: number; bottom: number; size: number };
  }
> = {
  phone: {
    ...{ side: 96, top: 10, bottom: 10, words: 16, ear: 76 },
    next: { right: 8, bottom: 12, size: 80 },
  },
  tablet: {
    ...{ side: 170, top: 60, bottom: 60, words: 27, ear: 118 },
    next: { right: 20, bottom: 30, size: 130 },
  },
  panel: {
    ...{ side: 250, top: 40, bottom: 40, words: 44, ear: 150 },
    next: { right: 30, bottom: 40, size: 180 },
  },
};

/** One animal in the journal: its name in every language, its home, its food and what is special. */
export function AnimalPage({ animal: id, explorer, next, onHome }: Props) {
  const stage = useStage();
  const { words, voice, locale } = useSpeech();
  const { caption, repeat } = useSaying(`animal.${id}.fun`, `animal.${id}.rarity`);
  const { names, places, food, habitat } = animalOf(id);

  const { side, top: above, bottom: below, words: size, ear, next: arrow } = LAYOUT[stage.kind];
  const book = { x: side, y: above, w: stage.w - 2 * side, h: stage.h - above - below };
  const line = Math.max(3, book.h * 0.009);
  const corner = book.h * 0.05;
  const half = book.w * 0.44;
  const animal = Math.min(half * 0.96, book.h * 0.72);

  // The right page. On a panel the ear buttons sit low, where children can reach them.
  const gap = book.h * 0.02;
  const x = book.x + half + book.h * 0.045;
  const w = book.w - half - book.h * 0.09;
  const top = book.y + book.h * 0.045;
  const bottom = book.y + book.h * 0.955;
  const namesHeight = LOCALES.length * (ear + gap);
  const isLow = stage.kind === 'panel';
  const namesTop = isLow ? bottom - namesHeight : top;
  const factsTop = isLow ? top : top + namesHeight + gap / 2;
  const factsHeight = bottom - top - namesHeight - gap;
  const picture = Math.min(factsHeight * 0.36, w * 0.17);
  // The name of an island is one long word, so its side is a little wider than that of the food.
  const homeWidth = w * 0.58;
  const told = { y: factsTop + picture * 1.1, h: (factsHeight - picture * 1.1) / 2 };
  const symbol = Math.min(told.h * 0.8, picture);
  const spoken = [locale, ...LOCALES.filter((other) => other !== locale)];

  return (
    <>
      <rect width={stage.w} height={stage.h} fill={colour.deep} />
      <rect
        {...{ x: book.x, y: book.y + line * 2, width: book.w, height: book.h, rx: corner }}
        fill={colour.ink}
      />
      <clipPath id="left-page">
        <rect x={book.x} y={book.y} width={half + corner} height={book.h} rx={corner} />
      </clipPath>
      <g clip-path="url(#left-page)">
        <g transform={`translate(${String(book.x)} ${String(book.y)})`}>
          <Scene habitat={habitat} w={half} h={book.h} />
        </g>
      </g>
      <Picture
        kind="animals"
        id={id}
        x={book.x + (half - animal) / 2}
        y={book.y + book.h * 0.93 - animal}
        size={animal}
      />
      <clipPath id="right-page">
        <rect x={book.x + half} y={book.y} width={book.w - half} height={book.h} />
      </clipPath>
      <rect
        clip-path="url(#right-page)"
        {...{ x: book.x, y: book.y, width: book.w, height: book.h, rx: corner }}
        fill={colour.white}
      />
      <path
        d={`M${String(book.x + half)} ${String(book.y)}v${String(book.h)}`}
        {...outline(line)}
      />
      <rect
        {...{ x: book.x, y: book.y, width: book.w, height: book.h, rx: corner }}
        fill="none"
        {...outline(line)}
      />

      {spoken.map((lang, i) => {
        const y = namesTop + i * (ear + gap);
        return (
          <g key={lang}>
            <RoundButton
              {...{ x, y, size: ear }}
              icon="ear"
              fill={i === 0 ? colour.sun : colour.foam}
              label={`${words('label.listen')}: ${names[lang]}`}
              onPress={() => {
                voice.say([`animal.${id}.name`], lang);
              }}
            />
            <Words
              x={x + ear * 1.12}
              y={y}
              w={w - ear * 1.12}
              h={ear}
              size={size * (i === 0 ? 1.4 : 1.12)}
              align="start"
              lang={lang}
            >
              {names[lang]}
            </Words>
          </g>
        );
      })}

      <Places places={places} x={x} y={factsTop} w={homeWidth} h={picture} size={size} />
      <Picture kind="foods" id={food} x={x + homeWidth} y={factsTop} size={picture} />
      <Words
        x={x + homeWidth + picture * 1.12}
        y={factsTop}
        w={w - homeWidth - picture * 1.12}
        h={picture}
        size={size}
        align="start"
      >
        {words(`food.${food}.name`)}
      </Words>

      {(['fun', 'rarity'] as const).map((topic, i) => {
        const y = told.y + i * told.h;
        const middle = (box: number) => (box - symbol) / 2;
        return (
          <g key={topic}>
            <g
              transform={`translate(${String(x + middle(picture))} ${String(y + middle(told.h))}) scale(${String(symbol / 100)})`}
            >
              {icons[topic === 'fun' ? 'star' : 'care']}
            </g>
            <Words
              x={x + picture * 1.12}
              y={y}
              w={w - picture * 1.12}
              h={told.h}
              size={size}
              align="start"
              light
            >
              {words(`animal.${id}.${topic}`)}
            </Words>
          </g>
        );
      })}

      <LiveWords>{caption}</LiveWords>
      <RoundButton
        x={stage.w - arrow.right - arrow.size}
        y={stage.h - arrow.bottom - arrow.size}
        size={arrow.size}
        icon={next.icon}
        fill={colour.sun}
        label={next.label}
        onPress={next.go}
      />
      <HomeButton explorer={explorer} onPress={onHome} />
      <EarButton onPress={repeat} />
    </>
  );
}
