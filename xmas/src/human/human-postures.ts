import type { JointAngles } from "./human-joints";
import { clearAngles, type SegmentName } from "./human-segments";
import { swim } from "./human-swim";

export type PostureName = "stand" | "fours" | "forearms" | "ahead" | "swim";

export type Posture = {
  readonly name: PostureName;
  readonly stride: number;
  readonly pitch: number;
  readonly pelvisHeight: number;
  readonly planted: readonly {
    readonly part: SegmentName;
    readonly from: number;
    readonly span: number;
  }[];
  angles(phase: number, effort: number, out: JointAngles): JointAngles;
};

const TAU = Math.PI * 2;
function wave(phase: number, shift = 0): number {
  return Math.sin(TAU * (phase + shift));
}

export function bump(phase: number, from: number, span: number): number {
  const t = (((phase - from) % 1) + 1) % 1;
  if (t >= span) return 0;
  return Math.sin((Math.PI * t) / span);
}

const stand: Posture = {
  name: "stand",
  stride: 1.4,
  pitch: 0,
  pelvisHeight: 0.93,
  planted: [
    { part: "footL", from: 0.4, span: 0.6 },
    { part: "footR", from: 0.9, span: 0.6 },
  ],
  angles(p, a, out) {
    const o = clearAngles(out);
    for (const [s, shift] of [
      ["L", 0],
      ["R", 0.5],
    ] as const) {
      const swing = bump(p, shift, 0.4);
      o[`thigh${s}`] = { x: -24 * a * wave(p, shift + 0.25) - 4 * a };
      o[`shin${s}`] = { x: 4 + a * (8 + 52 * swing) };
      o[`foot${s}`] = { x: -6 * a * swing + 6 * a * bump(p, shift + 0.45, 0.3) };
      o[`arm${s}`] = { x: 14 * a * wave(p, shift + 0.25), z: 6 };
      o[`fore${s}`] = { x: -12 - 14 * a };
    }
    o.chest = { y: 4 * a * wave(p, 0.25) };
    o.abdomen = { x: 3 * a };
    return out;
  },
};

const fours: Posture = {
  name: "fours",
  stride: 0.5,
  pitch: 78,
  pelvisHeight: 0.5,
  planted: [
    { part: "handL", from: 0.3, span: 0.75 },
    { part: "handR", from: 0.8, span: 0.75 },
  ],
  angles(p, a, out) {
    const o = clearAngles(out);
    for (const [s, shift] of [
      ["L", 0],
      ["R", 0.5],
    ] as const) {
      const armSwing = bump(p, shift, 0.3);
      const legSwing = bump(p, shift + 0.5, 0.3);
      const reach = wave(p, shift + 0.15);
      o[`girdle${s}`] = { y: -8 };
      o[`arm${s}`] = { x: -80 - 14 * a * reach - 10 * armSwing, z: 6 };
      o[`fore${s}`] = { x: -8 - 30 * armSwing, y: -70 };
      o[`hand${s}`] = { z: 55 - 20 * armSwing };
      o[`thigh${s}`] = { x: -82 + 14 * a * wave(p, shift + 0.65) - 10 * legSwing, z: 4 };
      o[`shin${s}`] = { x: 92 + 14 * legSwing };
      o[`foot${s}`] = { x: 38 };
    }
    o.abdomen = { x: -4 };
    o.chest = { x: -4, y: 5 * a * wave(p, 0.25) };
    o.head = { x: -35 };
    return out;
  },
};

const forearms: Posture = {
  name: "forearms",
  stride: 0.36,
  pitch: 90,
  pelvisHeight: 0.13,
  planted: [
    { part: "foreL", from: 0.35, span: 0.75 },
    { part: "foreR", from: 0.85, span: 0.75 },
    { part: "handL", from: 0.35, span: 0.75 },
    { part: "handR", from: 0.85, span: 0.75 },
  ],
  angles(p, a, out) {
    const o = clearAngles(out);
    for (const [s, shift] of [
      ["L", 0],
      ["R", 0.5],
    ] as const) {
      const reach = bump(p, shift, 0.35);
      const pull = 1 - reach;
      o[`girdle${s}`] = { y: -6, z: 6 };
      o[`arm${s}`] = { x: -78 - 22 * reach * a + 8 * pull * a, z: 18 + 6 * reach };
      o[`fore${s}`] = { x: -88 + 38 * reach * a, y: 10 };
      o[`hand${s}`] = { z: 10 };
      const draw = bump(p, shift + 0.45, 0.5) * a;
      const o2 = s === "L" ? "R" : "L";
      o[`thigh${o2}`] = { x: -10 - 30 * draw, y: 40 * draw, z: 10 + 33 * draw };
      o[`shin${o2}`] = { x: 15 + 50 * draw };
      o[`foot${o2}`] = { x: 46 - 16 * draw };
    }
    o.abdomen = { x: -10, z: 6 * a * wave(p, 0.2) };
    o.chest = { x: -16, y: 5 * a * wave(p, 0.2) };
    o.head = { x: -40 };
    return out;
  },
};

const ahead: Posture = {
  name: "ahead",
  stride: 0.3,
  pitch: 90,
  pelvisHeight: 0.12,
  planted: [
    { part: "handL", from: 0.3, span: 0.7 },
    { part: "handR", from: 0.8, span: 0.7 },
  ],
  angles(p, a, out) {
    const o = clearAngles(out);
    for (const [s, shift] of [
      ["L", 0],
      ["R", 0.5],
    ] as const) {
      const reach = bump(p, shift, 0.3);
      o[`girdle${s}`] = { x: -38 - 4 * reach, y: -12, z: 12 };
      o[`arm${s}`] = { x: -120 - 6 * reach * a + 8 * (1 - reach) * a, z: 12 };
      o[`fore${s}`] = { x: -6 - 14 * (1 - reach) * a, y: -78 };
      o[`hand${s}`] = { z: 20 };
      const push = bump(p, shift + 0.5, 0.5) * a;
      o[`thigh${s}`] = { x: -6 - 18 * push, z: 4 };
      o[`shin${s}`] = { x: 10 + 40 * push };
      o[`foot${s}`] = { x: 46 - 50 * push };
    }
    o.abdomen = { x: -4 };
    o.chest = { x: -4 };
    o.head = { x: -20 };
    return out;
  },
};

export const POSTURES: Record<PostureName, Posture> = { stand, fours, forearms, ahead, swim };
