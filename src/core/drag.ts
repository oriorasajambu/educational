import type { TargetedPointerEvent } from 'preact';
import { useState } from 'preact/hooks';

interface Spot {
  x: number;
  y: number;
}
interface Drag {
  pointer: number;
  from: Spot;
  now: Spot;
}

/** Less movement than this is a finger that isn't quite still, not a drag. In units. */
const STILL = 6;

/** Where on its drawing an event happened, in the units of that drawing. */
export function spotOf(event: MouseEvent, on: SVGGraphicsElement): Spot {
  const svg = on.ownerSVGElement ?? (on as SVGSVGElement);
  const toUnits = svg.getScreenCTM()?.inverse();
  const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(toUnits);
  return { x, y };
}

/**
 * Lets a finger or a mouse move a drawing. `onDrop` gets how far it was moved, and where the finger
 * was. Letting go puts the drawing back, so a drop that counts has to change the screen.
 */
export function useDrag(onDrop: (moved: Spot, finger: Spot) => void) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const moved = drag ? { x: drag.now.x - drag.from.x, y: drag.now.y - drag.from.y } : null;

  return {
    moved,
    handlers: {
      onPointerDown(event: TargetedPointerEvent<SVGGElement>) {
        if (drag || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        const from = spotOf(event, event.currentTarget);
        setDrag({ pointer: event.pointerId, from, now: from });
      },
      onPointerMove(event: TargetedPointerEvent<SVGGElement>) {
        if (event.pointerId !== drag?.pointer) return;
        setDrag({ ...drag, now: spotOf(event, event.currentTarget) });
      },
      onPointerUp(event: TargetedPointerEvent<SVGGElement>) {
        if (event.pointerId !== drag?.pointer) return;
        setDrag(null);
        const now = spotOf(event, event.currentTarget);
        const way = { x: now.x - drag.from.x, y: now.y - drag.from.y };
        if (Math.hypot(way.x, way.y) > STILL) onDrop(way, now);
      },
      onPointerCancel(event: TargetedPointerEvent<SVGGElement>) {
        if (event.pointerId === drag?.pointer) setDrag(null);
      },
    },
  };
}
