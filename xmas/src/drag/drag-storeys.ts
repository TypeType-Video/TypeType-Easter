import * as THREE from "three";
import { bake, keepLive } from "../core/bake";
import { range } from "../core/range";
import { MODELS } from "../finale/race-prop-models";
import { chance } from "../finale/slab-shape";
import { LOOKS, type Look } from "./drag-looks";
import { SLABS, STOREY, THICK } from "./drag-time";

const BACK = -2.4;
const FRONT = 1.5;
const WIDE = 10;
const GAP = 1.2;
const ARM = { x: 0.82, z: 0.1, radius: 0.34 };
const CELLS = { across: 14, deep: 10 };

type Span = readonly [number, number];
type Thing = { readonly object: THREE.Object3D; readonly floor: number; readonly seed: number };

export type Storeys = {
  readonly group: THREE.Group;
  open(k: number): void;
  jolt(t: number): void;
  reset(): void;
};

function paint(color: number, glow = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.9,
    emissive: glow,
    emissiveIntensity: glow ? 1.6 : 0,
  });
}

function block(into: THREE.Object3D, m: THREE.Material, x: Span, y: Span, z: Span): void {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]), m);
  mesh.position.set((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  into.add(mesh);
}

function walls(into: THREE.Group, look: Look, base: number): void {
  const top = base + STOREY - THICK;
  const dark = paint(0x2f1737);
  const high = paint(look.high);
  const back = (depth: number): Span => [BACK, BACK + depth];
  block(into, paint(look.low), [-WIDE, WIDE], [base, base + 1.2], [BACK - 0.1, BACK]);
  block(into, high, [-WIDE, WIDE], [base + 1.2, top], [BACK - 0.1, BACK]);
  block(into, dark, [-WIDE, WIDE], [top, top + THICK], [BACK - 0.1, BACK]);
  block(into, dark, [-WIDE, WIDE], [base + 1.17, base + 1.26], back(0.06));
  for (const side of [-5.8, 5.8])
    block(into, high, [side - 0.1, side + 0.1], [base, top], [BACK, FRONT - 0.4]);
  const { door, window } = look;
  block(into, dark, [door - 0.64, door + 0.64], [base, base + 2.32], back(0.08));
  block(into, paint(0xaa967b), [door - 0.53, door + 0.53], [base, base + 2.2], back(0.13));
  block(into, paint(0x33427f), [door - 0.2, door + 0.2], [base + 1.35, base + 1.9], back(0.15));
  block(into, dark, [window - 0.88, window + 0.88], [base + 1.36, base + 2.56], back(0.08));
  const night = paint(0x09144a, 0x131e56);
  for (const side of [-0.42, 0.42])
    block(
      into,
      night,
      [window + side - 0.36, window + side + 0.36],
      [base + 1.46, base + 2.46],
      back(0.11),
    );
}

function slab(into: THREE.Group, k: number, top: number, floor: number | null): THREE.Group {
  const concrete = paint(0x70546d);
  const rust = paint(0x8e4a47);
  const skin = paint(floor ?? 0x827589);
  const layers: readonly (readonly [Span, THREE.Material])[] = [
    [[top - 0.07, top], skin],
    [[top - 0.22, top - 0.07], concrete],
    [[top - THICK, top - 0.22], concrete],
  ];
  const deep = (FRONT - BACK) / CELLS.deep;
  for (const n of range(0, CELLS.deep))
    for (const side of [-1, 1])
      layers.forEach(([y, material], q) => {
        const edge = side * (GAP + 0.45 * chance(n * 3 + q, k, side + 41));
        const z: Span = [BACK + deep * n, BACK + deep * (n + 1)];
        block(into, material, [Math.min(edge, side * WIDE), Math.max(edge, side * WIDE)], y, z);
        if (q !== 1 || chance(n, k + side, 42) < 0.4) return;
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.5, 5), rust);
        rod.position.set(edge - side * 0.2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
        rod.rotation.z = Math.PI / 2 + side * (chance(n, k, 43) - 0.25) * 1.1;
        into.add(rod);
      });
  const middle = new THREE.Group();
  const wide = (2 * GAP + 0.9) / CELLS.across;
  for (const c of range(0, CELLS.across))
    for (const n of range(0, CELLS.deep)) {
      const x = -GAP - 0.45 + wide * (c + 0.5);
      const z = BACK + deep * (n + 0.5);
      const reach = ARM.radius * (0.8 + 0.5 * chance(c, n + k, 44));
      if (Math.hypot(Math.abs(x) - ARM.x, (z - ARM.z) * 0.7) < reach) continue;
      for (const [y, material] of layers)
        block(middle, material, [x - wide / 2, x + wide / 2], y, [z - deep / 2, z + deep / 2]);
    }
  return middle;
}

export function createStoreys(): Storeys {
  const group = new THREE.Group();
  const middles: THREE.Group[] = [];
  const things: Thing[] = [];
  const shell = new THREE.Group();
  middles.push(slab(shell, 0, -0.142, null));
  LOOKS.forEach((look, i) => {
    const level = new THREE.Group();
    const base = -(i + 1) * STOREY;
    walls(level, look, base);
    const lamp = i % 2 ? -1.9 : 1.9;
    const top = base + STOREY - THICK;
    const light = paint(0xffffff, look.lamp);
    block(level, light, [lamp - 0.7, lamp + 0.7], [top - 0.1, top - 0.02], [-0.9, -0.55]);
    const middle = slab(level, i + 1, base, look.floor);
    look.things.forEach(([kind, x, z, yaw], n) => {
      const object = MODELS[kind].build();
      object.position.set(x, base, z);
      object.rotation.y = yaw;
      bake(object);
      keepLive(object);
      level.add(object);
      things.push({ object, floor: base, seed: n + i * 7 });
    });
    middles.push(middle);
    for (const part of [level, middle]) part.scale.z = look.flat;
    group.add(level);
    bake(level);
  });
  bake(shell);
  group.add(shell, ...middles);
  for (const middle of middles) bake(middle);
  return {
    group,
    open(k) {
      const middle = middles[k];
      if (middle) middle.visible = false;
    },
    jolt(t) {
      for (const { object, floor, seed } of things) {
        const hop = { up: 0, turn: 0 };
        for (const at of SLABS) {
          const age = t - at - 0.05 * chance(seed, 45);
          const long = 0.34 + 0.22 * chance(seed, 46);
          if (age <= 0 || age >= long) continue;
          const p = age / long;
          hop.up = (0.12 + 0.16 * chance(seed, 47)) * 4 * p * (1 - p);
          hop.turn = 0.09 * Math.sin(p * Math.PI * 2) * (seed % 2 ? 1 : -1);
        }
        object.position.y = floor + hop.up;
        object.rotation.z = hop.turn;
      }
    },
    reset() {
      for (const middle of middles) middle.visible = true;
    },
  };
}
