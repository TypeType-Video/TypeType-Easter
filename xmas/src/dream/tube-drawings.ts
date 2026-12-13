import type * as THREE from "three";
import { seeded } from "../core/random";
import { indices } from "../core/range";
import type { Cell } from "./brush";
import { bentDecals, type Decal } from "./decals";
import type { Bend } from "./decals-bent";
import { pick } from "./pick";
import { LOWER } from "./pool-size";
import { inward } from "./tube-place";
import { arcAt, CY, DOOR_S, lineAt, section, surface } from "./tube-size";

const BITS = 8;

function walkRound(s: number, th: number, far: number): number {
  return indices(0, BITS).reduce((at) => at + far / BITS / arcAt(s, at), th);
}

export function drawTunnel(group: THREE.Group) {
  const rand = seeded(44);
  const list: Decal[] = [];
  const bends: Bend[] = [];
  const put = (cell: Cell, s: number, th: number, size: number, turn = 0): void => {
    const at = surface(s, th).clone();
    const flat = Math.abs(inward(s, th).y) > 0.7;
    const side = Math.cos(th) > 0 ? 1 : -1;
    list.push({ cell, at, size, turn });
    bends.push((across, high) => {
      const along = flat ? high : side * across;
      const round = flat ? across : side * high;
      const angle = walkRound(s, th, round);
      const p = surface(s + along, angle).clone();
      const normal = inward(s + along, angle).clone();
      return { at: p.addScaledVector(normal, 0.02), normal };
    });
  };
  const wallTh = (side: -1 | 1, y: number, s: number): number => {
    const { a } = section(s);
    return Math.atan2(y - CY, side * a);
  };
  const cells: Cell[] = [
    "house",
    "cat",
    "tulip",
    "family",
    "butterfly",
    "fish",
    "star",
    "rainbow",
    "daisy",
    "snowman",
    "boat",
    "violet",
    "heart",
    "fir",
  ];
  for (const i of indices(0, 18)) {
    const s = 3 + i * 2.25;
    const side = i % 2 ? 1 : -1;
    if (side < 0 && Math.abs(s - DOOR_S) < 1.6) continue;
    put(
      pick(cells, i % 14),
      s,
      wallTh(side, LOWER.y + 1.35 + rand() * 0.8, s),
      0.95 + rand() * 0.6,
      (rand() - 0.5) * 0.3,
    );
  }
  for (const i of indices(0, 12))
    put(
      pick(["daisy", "tulip", "violet"] as const, i % 3),
      24 + i * 1.6,
      Math.PI / 2 + (i % 2 ? 0.45 : -0.4) * (0.5 + rand()),
      0.9 + rand() * 0.5,
      rand() * 6,
    );
  for (const i of indices(0, 16)) {
    const s = 52 + i * 2.2;
    put(
      pick(cells, (i * 5) % 14),
      s,
      lineAt(s) + (i % 2 ? 1 : -1) * (0.95 + rand() * 0.55),
      1.1 + rand() * 0.7,
      rand() * 6,
    );
  }
  for (const i of indices(0, 9)) {
    const s = 87 + i * 2.6;
    put(
      pick(
        ["daisy", "sun", "tulip", "cat", "violet", "house", "butterfly", "star", "heart"] as const,
        i,
      ),
      s,
      Math.PI / 2 + (i % 2 ? 1 : -1) * (0.9 + rand() * 0.8),
      3.4 + rand() * 1.8,
      rand() * 0.8 - 0.4,
    );
  }
  const art = bentDecals(list, bends, { glow: 0 });
  art.u.uDay.value = 1;
  group.add(art.mesh);
  return { list, art };
}
