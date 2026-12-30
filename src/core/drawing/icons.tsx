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
} satisfies Record<string, JSX.Element>;

export type Icon = keyof typeof icons;
