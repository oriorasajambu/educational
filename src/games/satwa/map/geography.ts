import type { Kind, Stage } from '../../../core/stage';
import outlines from './outlines.json';

/** Longitude and latitude in degrees, or a spot on the stage. */
export type Point = readonly [x: number, y: number];
type Rings = Record<string, Point[][]>;

const land = outlines.places as unknown as Rings;
const enlarged = outlines.enlarged as unknown as Rings;
/** The parts of Borneo, New Guinea and Timor outside Indonesia. They are drawn, but paler. */
const abroad = outlines.pale as unknown as Point[][];

export interface MapLayout {
  /** Units for one degree. */
  scale: number;
  /** Where 6° north lies, and which longitude is on the left edge. */
  top: number;
  left: number;
  west: number;
  bubble: number;
  label: number;
  line: number;
  /** Half the size of the area that a finger can press on an island. */
  hit: number;
  /** How far from an island a tap or a drop still counts for it. */
  reach: number;
  /** The animal on its boat, in the empty sea under Sumatra. */
  boat: { x: number; y: number; size: number };
}

const NORTH = 6;

export function mapLayout({ kind, w, h }: Stage): MapLayout {
  switch (kind) {
    case 'phone':
      return {
        ...{ scale: w / 53.5, top: 88, left: 0, west: 89 },
        ...{ bubble: 41, label: 15, line: 2.6, hit: 41, reach: 120 },
        boat: { x: 14, y: h - 142, size: 128 },
      };
    case 'tablet':
      return {
        ...{ scale: w / 51.5, top: 178 + (h - 800) / 3, left: 0, west: 90.3 },
        ...{ bubble: 60, label: 24, line: 4, hit: 60, reach: 170 },
        boat: { x: 36, y: h - 314, size: 270 },
      };
    case 'panel':
      return {
        ...{ scale: 29.5, top: 524 + (h - 1080) / 2, left: 250, west: 94 },
        ...{ bubble: 78, label: 34, line: 5, hit: 78, reach: 210 },
        boat: { x: 70, y: h - 280, size: 250 },
      };
  }
}

/** The middle of each island, and on which side of it the animal has room to land. */
const PLACES: Record<string, { at: Point; beside: Point }> = {
  sumatra: { at: [101.6, -0.6], beside: [-0.74, 1] },
  jawa: { at: [109.7, -7.1], beside: [-1.15, 0.36] },
  bali: { at: [115.1, -8.4], beside: [-0.95, 0.12] },
  kalimantan: { at: [113.6, -0.6], beside: [-1.1, 0.62] },
  sulawesi: { at: [120.7, -2.2], beside: [1.1, 0.5] },
  'nusa-tenggara': { at: [119.6, -8.7], beside: [0.95, 0.12] },
  maluku: { at: [128.2, -1.6], beside: [-1.12, 0.4] },
  papua: { at: [137, -4.1], beside: [-1, 0.6] },
};

/** Small islands are enlarged in a bubble, as close to the real spot as there is room. */
const BUBBLES: Record<Kind, Record<string, Point>> = {
  phone: { bali: [115.6, -9.4], 'nusa-tenggara': [122.8, -9.4], maluku: [128, -1.6] },
  tablet: { bali: [114.6, -11.4], 'nusa-tenggara': [120.4, -11.2], maluku: [127.8, -1.8] },
  panel: { bali: [115.4, -9.3], 'nusa-tenggara': [121.4, -9.3], maluku: [127.8, -1.8] },
};

function placeOf(id: string) {
  const place = PLACES[id];
  if (!place) throw new Error(`The map has no ${id}`);
  return place;
}

export const project = ({ scale, top, left, west }: MapLayout, [lon, lat]: Point): Point => [
  left + (lon - west) * scale,
  top + (NORTH - lat) * scale,
];

/** Where the child sees a place: its middle, or the middle of its bubble. */
export const centreOf = (layout: MapLayout, kind: Kind, id: string): Point =>
  project(layout, BUBBLES[kind][id] ?? placeOf(id).at);

/** The real spot of a place, which a bubble points to. */
export const anchorOf = (layout: MapLayout, id: string): Point => project(layout, placeOf(id).at);

export const besideOf = (id: string): Point => placeOf(id).beside;

/** The nearest of these places, or nothing when the spot is far out at sea. */
export function nearestPlace(
  layout: MapLayout,
  kind: Kind,
  places: readonly string[],
  [x, y]: Point,
): string | undefined {
  return places
    .map((id) => {
      const [cx, cy] = centreOf(layout, kind, id);
      return { id, far: Math.hypot(cx - x, cy - y) };
    })
    .filter(({ far }) => far < layout.reach)
    .sort((a, b) => a.far - b.far)[0]?.id;
}

const round = (value: number) => String(Math.round(value * 10) / 10);

/** A closed line through the middles between the points, so the coast has no sharp corners. */
function smooth(points: readonly Point[]): string {
  const middle = ([ax, ay]: Point, [bx, by]: Point) =>
    `${round((ax + bx) / 2)} ${round((ay + by) / 2)}`;
  const last = points.at(-1);
  const first = points[0];
  if (!last || !first) return '';
  const curves = points.map(
    (point, i) => `Q${round(point[0])} ${round(point[1])} ${middle(point, points[i + 1] ?? first)}`,
  );
  return `M${middle(last, first)}${curves.join('')}Z`;
}

const draw = (layout: MapLayout, rings: readonly (readonly Point[])[]) =>
  rings.map((ring) => smooth(ring.map((point) => project(layout, point)))).join('');

export const coastOf = (layout: MapLayout, id: string) => draw(layout, land[id] ?? []);
export const coastAbroad = (layout: MapLayout) => draw(layout, abroad);
/** The part of the same island outside Indonesia, for the two islands in play that have one. */
export const coastAbroadOf = (layout: MapLayout, id: string) =>
  draw(
    layout,
    abroad.filter(([first]) => first && id === ownerOf(first)),
  );
/** Timor, between the two, belongs to neither: Nusa Tenggara shows in a bubble without it. */
const ownerOf = ([longitude]: Point) =>
  longitude < 120 ? 'kalimantan' : longitude > 135 ? 'papua' : null;

/** The outline of some rings, scaled to fit a width and centred on 0,0. */
export function outlineOf(id: string, width: number): string {
  const rings = enlarged[id] ?? land[id] ?? [];
  const points = rings.flat();
  const xs = points.map(([lon]) => lon);
  const ys = points.map(([, lat]) => -lat);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const scale = width / Math.max(right - left, bottom - top);
  return rings
    .map((ring) =>
      smooth(
        ring.map(([lon, lat]): Point => [
          (lon - (left + right) / 2) * scale,
          (-lat - (top + bottom) / 2) * scale,
        ]),
      ),
    )
    .join('');
}
