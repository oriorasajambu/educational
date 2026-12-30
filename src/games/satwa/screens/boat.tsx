import type { ComponentChildren } from 'preact';
import { colour, outline } from '../../../core/theme';

/** A boat of 100 by 100 with something standing in it. */
export function Boat({ children }: { children: ComponentChildren }) {
  return (
    <>
      <ellipse cx={50} cy={97} rx={56} ry={7} fill="#8fd3df" />
      {children}
      <path
        d="M-2 66C20 76 80 76 102 66C100 88 86 98 74 98H26C14 98 0 88 -2 66Z"
        fill={colour.bark}
        {...outline(2.7)}
      />
      <path
        d="M10 85C30 90 70 90 90 85"
        fill="none"
        stroke={colour.sand}
        stroke-width={3}
        stroke-linecap="round"
      />
    </>
  );
}
