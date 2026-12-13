import { seeded } from "../core/random";
import { rangeTo } from "../core/range";
import { FACES, inSight, LINES, onWall, type Spot, seen, type Wall } from "./view";

type Placed = readonly [x: number, y: number, w: number, h: number, a: number, red: number];
export type Names = Readonly<Record<Wall, readonly Placed[]>>;
export type Dab = { readonly at: Spot; readonly wide: number };
export type Kind = "lead" | "name" | "pastel" | "lamp";
export type Stroke = {
  readonly kind: Kind;
  readonly dabs: readonly Dab[];
  readonly colour: string;
  readonly inside: readonly Spot[];
};

export const LAMP: Spot = [0.04, -0.345];
const LEGIBLE = 0.04;
const MOST = 34;
const HATCH = 0.062;
const random = seeded(24);

function between(a: Spot, b: Spot, k: number): Spot {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

function shaky([x, y]: Spot, by: number): Spot {
  return [x + (random() - 0.5) * by, y + (random() - 0.5) * by];
}

function leads(): Stroke[] {
  return LINES.map((line) => {
    const spots = line.map(seen);
    const dabs = spots.flatMap((spot, k) => {
      const next = spots[k + 1];
      if (!next) return [];
      const steps = Math.max(2, Math.ceil(Math.hypot(next[0] - spot[0], next[1] - spot[1]) / 0.05));
      return rangeTo(0, steps).map((n) => ({
        at: shaky(between(spot, next, n / steps), 0.0022),
        wide: 0.0034,
      }));
    });
    return { kind: "lead", dabs, colour: "#8d8a88", inside: [] };
  });
}

function nameStroke(wall: Wall, [x, y, w, h, a, red]: Placed): Stroke | null {
  const along: Spot = [Math.cos(a), Math.sin(a)];
  const point = (k: number, down: number) =>
    onWall(
      wall,
      x + along[0] * w * k - along[1] * h * down,
      y + along[1] * w * k + along[0] * h * down,
    );
  if (!inSight(point(0, 0.5)) || !inSight(point(1, 0.5))) return null;
  const dabs = rangeTo(0, 14).map((n) => {
    const [top, low] = [seen(point(n / 14, -0.04)), seen(point(n / 14, 1.08))];
    return { at: between(top, low, 0.5), wide: Math.hypot(top[0] - low[0], top[1] - low[1]) };
  });
  return { kind: "name", dabs, colour: red ? "#b3202a" : "#3b3b42", inside: [] };
}

function size({ dabs }: Stroke): number {
  return dabs.reduce((sum, { wide }) => sum + wide, 0) / dabs.length;
}

function nearestFirst(strokes: readonly Stroke[]): Stroke[] {
  const left = [...strokes];
  const out: Stroke[] = [];
  while (left.length > 0) {
    const [x, y] = out.at(-1)?.dabs.at(-1)?.at ?? [-0.5, -0.2];
    const far = ({ dabs }: Stroke): number => {
      const [a, b] = dabs[0]?.at ?? [9, 9];
      return Math.hypot(a - x, b - y);
    };
    left.sort((a, b) => far(a) - far(b));
    out.push(...left.splice(0, 1));
  }
  return out;
}

function names(placed: Names, half: number): Stroke[] {
  const walls = ["front", "left", "right", "roof"] as const;
  const all = walls
    .flatMap((wall) => placed[wall].map((name) => nameStroke(wall, name)))
    .filter((stroke) => stroke !== null)
    .filter(
      ({ dabs }) =>
        dabs.filter(({ at: [x, y] }) => Math.abs(x) < half && Math.abs(y) < 0.5).length > 6,
    )
    .filter((stroke) => size(stroke) > LEGIBLE)
    .filter(({ dabs }) =>
      dabs.every(({ at }) => Math.hypot(at[0] - LAMP[0], at[1] - LAMP[1]) > 0.2),
    );
  const red = all.filter(({ colour }) => colour === "#b3202a");
  const dark = all.filter((stroke) => !red.includes(stroke)).sort((a, b) => size(b) - size(a));
  return [...nearestFirst(red), ...nearestFirst(dark.slice(0, MOST - red.length))];
}

function hatching(face: readonly Spot[], half: number, colour: string, tilt: number): Stroke {
  const box = {
    x0: Math.max(-half, Math.min(...face.map(([x]) => x))),
    x1: Math.min(half, Math.max(...face.map(([x]) => x))),
    y0: Math.max(-0.52, Math.min(...face.map(([, y]) => y))),
    y1: Math.min(0.52, Math.max(...face.map(([, y]) => y))),
  };
  const slant = tilt * (box.y1 - box.y0);
  const lanes = rangeTo(box.x0 - Math.max(0, slant), box.x1 - Math.min(0, slant) + HATCH, HATCH);
  const dabs = lanes.flatMap((x, n) => {
    const ends: Spot[] = [
      [x, box.y0],
      [x + slant, box.y1],
    ];
    const [from = LAMP, to = LAMP] = n % 2 ? ends.reverse() : ends;
    return rangeTo(0, 5).map((k) => ({ at: shaky(between(from, to, k / 5), 0.014), wide: 0.1 }));
  });
  return { kind: "pastel", dabs, colour, inside: face };
}

function pastels(half: number): Stroke[] {
  const faces = [
    ["floor", "#cfcfd2", 0.5],
    ["left", "#d9d5cc", -0.35],
    ["front", "#e6e0cf", 0.4],
    ["right", "#d9d5cc", 0.35],
    ["roof", "#d3d0ca", -0.5],
  ] as const;
  return faces.map(([face, colour, tilt]) => hatching(FACES[face].map(seen), half, colour, tilt));
}

function lamp(): Stroke {
  const dabs = rangeTo(0, 150).map((n) => {
    const r = 0.015 + 0.23 * (n / 150);
    const a = Math.sqrt(n) * 3.1;
    return { at: [LAMP[0] + Math.cos(a) * r, LAMP[1] + Math.sin(a) * r] as const, wide: 0.075 };
  });
  return { kind: "lamp", dabs, colour: "#f4c33c", inside: [] };
}

export function planRoom(placed: Names, half: number): Stroke[] {
  return [...leads(), ...names(placed, half), ...pastels(half), lamp()];
}
