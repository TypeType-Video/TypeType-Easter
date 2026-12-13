import * as THREE from "three";
import type { Baker } from "./fissure-bake";
import { edgeAt, OUT, STOREY, THICK } from "./fissure-cut";
import { type Kind, MODELS } from "./race-prop-models";
import { chance } from "./slab-shape";

type Spot = readonly [Kind, number, number, number];

type Room = {
  readonly low: number;
  readonly high: number;
  readonly floor: number;
  readonly lamp: number;
  readonly power: number;
  readonly things: readonly Spot[];
};

const ROOMS: readonly Room[] = [
  {
    low: 0xa9c9a4,
    high: 0xeeece4,
    floor: 0xcfccc0,
    lamp: 0xffe2b4,
    power: 3.4,
    things: [
      ["stretcher", 1.5, -1.6, 1.4],
      ["drip", 2.5, -0.9, 0],
      ["stretcher", 1.7, 1.4, 1.7],
      ["seat", 3.2, 0.2, -1.2],
      ["plant", 3.6, 2.4, 0],
    ],
  },
  {
    low: 0x8fb4cf,
    high: 0xe6eef2,
    floor: 0xb7c2c6,
    lamp: 0xc9e6ff,
    power: 3.8,
    things: [
      ["trolley", 0.9, -1.1, 0.4],
      ["bottle", 3.5, 2.2, 0],
      ["stool", 1.7, 0.4, 0],
      ["trolley", 2.8, 1.5, 1.2],
      ["drip", 1.4, 2, 0],
    ],
  },
  {
    low: 0xd9a88e,
    high: 0xf3e6d6,
    floor: 0xc9b08c,
    lamp: 0xffc27a,
    power: 3,
    things: [
      ["seat", 0.8, -1.8, 0.2],
      ["seat", 0.8, -1.2, -0.2],
      ["seat", 1, 1.9, 2.8],
      ["plant", 3.3, -2.3, 0],
      ["files", 2.2, 0.3, 0.6],
      ["greyBin", 3.4, 1.2, 0],
    ],
  },
  {
    low: 0xc9b45a,
    high: 0xe9e4cf,
    floor: 0x8e8a80,
    lamp: 0xfff0c0,
    power: 2.4,
    things: [
      ["linen", 0.9, 0.9, 0.8],
      ["box", 1.6, -1.2, 0.3],
      ["box", 2.1, -1.5, 1.1],
      ["box", 2, -0.7, 2],
      ["yellowBin", 3.2, 1.8, 0],
      ["greyBin", 3.5, 0.4, 0],
    ],
  },
  {
    low: 0x4d565c,
    high: 0x71797c,
    floor: 0x55585a,
    lamp: 0xff5a3c,
    power: 2.6,
    things: [
      ["bottle", 1.4, -1.4, 0],
      ["bottle", 1.8, -1.2, 0],
      ["bottle", 1.6, -0.9, 0],
      ["trolley", 2.8, 1.1, 0.7],
    ],
  },
];

const turn = new THREE.Euler();
const spin = new THREE.Quaternion();
const size = new THREE.Vector3(1, 1, 1);

export function roomAt(level: number, side: number, k: number): Room {
  const pick = Math.floor(chance(level * 5 + side, k, 31) * ROOMS.length);
  return ROOMS[pick] ?? (ROOMS[0] as Room);
}

export function furnish(
  bake: Baker,
  room: Room,
  level: number,
  side: -1 | 1,
  from: number,
  to: number,
): void {
  const base = -level * STOREY;
  const mid = (from + to) / 2;
  const x = (n: number): number => side * n;
  const [low, high] = [new THREE.Color(room.low), new THREE.Color(room.high)];
  const top = base + STOREY - THICK;
  for (const [y0, y1, color] of [
    [base, base + 1.25, low],
    [base + 1.25, top, high],
  ] as const) {
    const [z0, z1] = side > 0 ? [to, from] : [from, to];
    bake.quad([x(OUT), y0, z0], [x(OUT), y0, z1], [x(OUT), y1, z1], [x(OUT), y1, z0], color);
  }
  const glow = new THREE.Color(room.lamp);
  const works = chance(level * 3 + side, mid, 32) > 0.16;
  const lampX = x(Math.min(OUT - 1.4, edgeAt(level, side, mid) + 1.7));
  bake.solid(
    new THREE.BoxGeometry(0.3, 0.05, 1.3).translate(lampX, top - 0.06, mid),
    works ? glow.clone().multiplyScalar(2.6) : new THREE.Color(0x3a3d40),
    undefined,
    works ? 1 : 0,
  );
  if (works)
    bake.lamp({ at: new THREE.Vector3(lampX, top - 0.45, mid), color: glow, power: room.power });
  for (const [i, [kind, out, along, yaw]] of room.things.entries()) {
    const z = mid + along + (chance(i, mid, 33) - 0.5) * 0.4;
    if (z < Math.min(from, to) + 0.4 || z > Math.max(from, to) - 0.4) continue;
    const lip = edgeAt(level, side, z);
    const near = lip + out - 0.35;
    if (near > OUT - 0.3) continue;
    const tips = out < 1 && chance(i, level + mid, 34) < 0.6;
    turn.set(0, yaw + side, tips ? side * 0.32 : 0, "ZYX");
    bake.object(
      MODELS[kind].build(),
      new THREE.Matrix4().compose(
        new THREE.Vector3(x(tips ? lip + 0.1 : near), base + (tips ? -0.06 : 0.004), z),
        spin.setFromEuler(turn),
        size,
      ),
    );
  }
}
