import { createContext, type ComponentChildren } from 'preact';
import { useContext, useEffect, useState } from 'preact/hooks';

/** Each kind of screen has its own layout, in its own units. */
export type Kind = 'phone' | 'tablet' | 'panel';
export interface Stage {
  kind: Kind;
  /** The size in units, which stay the same on a smaller or larger screen of the same kind. */
  w: number;
  h: number;
}

const clamp = (low: number, value: number, high: number) => Math.min(high, Math.max(low, value));

/** Chooses the layout for a screen that is held sideways. `touch` is false for a mouse. */
export function stageFor(width: number, height: number, touch: boolean): Stage {
  const ratio = width / Math.max(1, height);
  if (height < 560) return { kind: 'phone', h: 360, w: Math.round(clamp(620, 360 * ratio, 860)) };
  if (touch && width >= 1600)
    return { kind: 'panel', w: 1920, h: Math.round(clamp(1080, 1920 / ratio, 1200)) };
  return { kind: 'tablet', w: 1280, h: Math.round(clamp(720, 1280 / ratio, 960)) };
}

function measure(): Stage {
  return stageFor(innerWidth, innerHeight, matchMedia('(any-pointer: coarse)').matches);
}

const StageContext = createContext<Stage | null>(null);

export function useStage(): Stage {
  const stage = useContext(StageContext);
  if (!stage) throw new Error('useStage needs a Stage around it');
  return stage;
}

/** Fills the window with one drawing, scaled to fit. Every screen of the game is drawn on it. */
export function Stage({ children }: { children: ComponentChildren }) {
  const [stage, setStage] = useState(measure);
  useEffect(() => {
    const update = () => {
      setStage(measure());
    };
    addEventListener('resize', update);
    return () => {
      removeEventListener('resize', update);
    };
  }, []);

  return (
    <StageContext.Provider value={stage}>
      <svg
        viewBox={`0 0 ${String(stage.w)} ${String(stage.h)}`}
        class="fixed inset-0 h-full w-full touch-manipulation select-none"
      >
        {children}
      </svg>
    </StageContext.Provider>
  );
}
