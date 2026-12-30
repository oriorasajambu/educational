import type { JSX } from 'preact';
import { colour, outline } from '../theme';

/** Pictures on buttons, each in a box of 100 by 100. */
export const icons = {
  home: (
    <>
      <path d="M50 18L86 50H76V82H24V50H14Z" fill={colour.white} {...outline(7)} />
      <path d="M41 82V60H59V82Z" fill={colour.ink} />
    </>
  ),
  ear: (
    <>
      <path
        d="M34 62C22 40 34 16 56 16C78 16 86 38 74 54C66 64 66 84 48 84C38 84 34 76 36 70Z"
        fill="#ffd9b0"
        {...outline(7)}
      />
      <path d="M44 42C44 30 64 30 63 44C62 54 50 52 52 64" fill="none" {...outline(6)} />
    </>
  ),
  next: <path d="M34 20L78 50L34 80Z" fill={colour.ink} {...outline(10)} />,
  back: <path d="M66 20L22 50L66 80Z" fill={colour.ink} {...outline(10)} />,
  plus: <path d="M50 22V78M22 50H78" fill="none" {...outline(14)} />,
  boat: (
    <>
      <path d="M46 14V62H16Z" fill={colour.white} {...outline(6)} />
      <path d="M56 24V62H82Z" fill={colour.coral} {...outline(6)} />
      <path d="M12 68H90L76 88H26Z" fill={colour.bark} {...outline(6)} />
    </>
  ),
  book: (
    <>
      <path
        d="M50 28C38 18 22 18 12 22V78C22 74 38 74 50 84C62 74 78 74 88 78V22C78 18 62 18 50 28Z"
        fill={colour.white}
        {...outline(7)}
      />
      <path d="M50 28V82M24 38h12M24 52h12M64 38h12M64 52h12" fill="none" {...outline(5)} />
    </>
  ),
  'grown-up': (
    <>
      <circle cx={50} cy={30} r={15} fill={colour.white} {...outline(7)} />
      <path d="M20 84C20 62 32 54 50 54C68 54 80 62 80 84Z" fill={colour.white} {...outline(7)} />
    </>
  ),
  star: (
    <path
      d="M50 14L61 38L87 41L68 59L73 85L50 72L27 85L32 59L13 41L39 38Z"
      fill={colour.sun}
      {...outline(6)}
    />
  ),
  care: (
    <>
      <path
        d="M50 58C28 42 32 22 44 22C48 22 50 26 50 28C50 26 52 22 56 22C68 22 72 42 50 58Z"
        fill={colour.coral}
        {...outline(5)}
      />
      <path
        d="M14 60C26 58 32 70 44 70H58M14 84H52C66 84 78 74 88 62"
        fill="none"
        {...outline(7)}
      />
    </>
  ),
} satisfies Record<string, JSX.Element>;

export type Icon = keyof typeof icons;
