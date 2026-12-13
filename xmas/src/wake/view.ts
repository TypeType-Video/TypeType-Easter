export type Spot = readonly [x: number, y: number];
export type Wall = "front" | "left" | "right" | "roof";
type Far = readonly [x: number, y: number, z: number];

const W = 2.6;
const D = 5.2;
const HIGH = 2.8;
const EYE = { y: 1.62, z: 3.4 } as const;
const LENS = 2 * Math.tan((36 * Math.PI) / 180);
const NEAR = 0.35;
const PAGE = { wide: 2560, high: 1378, roof: 2560 } as const;

export function seen([x, y, z]: Far): Spot {
  const depth = Math.max(NEAR, EYE.z - z) * LENS;
  return [x / depth, (EYE.y - y) / depth];
}

export function inSight([, , z]: Far): boolean {
  return EYE.z - z > NEAR;
}

export function onWall(wall: Wall, x: number, y: number): Far {
  const u = x / PAGE.wide;
  const v = y / (wall === "roof" ? PAGE.roof : PAGE.high);
  if (wall === "front") return [(u - 0.5) * 2 * W, HIGH * (1 - v), 0];
  if (wall === "left") return [-W, HIGH * (1 - v), D * (1 - u)];
  if (wall === "right") return [W, HIGH * (1 - v), D * u];
  return [(u - 0.5) * 2 * W, HIGH, D * (1 - v)];
}

const Z = EYE.z - NEAR;

export const FACES = {
  floor: [
    [-W, 0, Z],
    [-W, 0, 0],
    [W, 0, 0],
    [W, 0, Z],
  ],
  left: [
    [-W, 0, Z],
    [-W, 0, 0],
    [-W, HIGH, 0],
    [-W, HIGH, Z],
  ],
  right: [
    [W, 0, Z],
    [W, 0, 0],
    [W, HIGH, 0],
    [W, HIGH, Z],
  ],
  roof: [
    [-W, HIGH, Z],
    [-W, HIGH, 0],
    [W, HIGH, 0],
    [W, HIGH, Z],
  ],
  front: [
    [-W, 0, 0],
    [-W, HIGH, 0],
    [W, HIGH, 0],
    [W, 0, 0],
  ],
} as const satisfies Record<string, readonly Far[]>;

const JAMB = 0.61;
const LINTEL = 2.21;
const LEAF = 0.5;

function frame(x0: number, y0: number, x1: number, y1: number): Far[] {
  return [
    [x0, y0, 0],
    [x0, y1, 0],
    [x1, y1, 0],
    [x1, y0, 0],
  ];
}

export const LINES: readonly (readonly Far[])[] = [
  [...FACES.front, FACES.front[0]],
  [FACES.floor[0], FACES.floor[1]],
  [FACES.roof[0], FACES.roof[1]],
  [FACES.roof[3], FACES.roof[2]],
  [FACES.floor[3], FACES.floor[2]],
  frame(-JAMB, 0, JAMB, LINTEL),
  frame(-LEAF, 0, LEAF, 2.1),
  [...frame(-0.37, 1.05, 0.37, 1.91), [-0.37, 1.05, 0]],
  [...frame(-0.37, 0.19, 0.37, 0.91), [-0.37, 0.19, 0]],
];
