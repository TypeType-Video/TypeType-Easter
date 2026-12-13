import type { SegmentName } from "./human-segments";

type Range = readonly [number, number];
export type Limits = { readonly x: Range; readonly y: Range; readonly z: Range };

export type JointSpec = {
  readonly limits: Limits;
  readonly torque: number;
  readonly hz: number;
};

const SPEC: Record<string, JointSpec> = {
  abdomen: { limits: { x: [-25, 45], y: [-10, 10], z: [-20, 20] }, torque: 220, hz: 6 },
  chest: { limits: { x: [-15, 30], y: [-30, 30], z: [-20, 20] }, torque: 180, hz: 6 },
  head: { limits: { x: [-60, 45], y: [-70, 70], z: [-40, 40] }, torque: 40, hz: 5 },
  girdle: { limits: { x: [-45, 10], y: [-30, 30], z: [-10, 40] }, torque: 80, hz: 5 },
  arm: { limits: { x: [-130, 50], y: [-70, 90], z: [-30, 120] }, torque: 70, hz: 5 },
  fore: { limits: { x: [-145, 3], y: [-80, 80], z: [-5, 5] }, torque: 60, hz: 5 },
  hand: { limits: { x: [-20, 35], y: [-5, 5], z: [-75, 65] }, torque: 12, hz: 4 },
  thigh: { limits: { x: [-120, 20], y: [-40, 45], z: [-25, 45] }, torque: 200, hz: 5 },
  shin: { limits: { x: [0, 135], y: [-10, 10], z: [-3, 3] }, torque: 180, hz: 5 },
  foot: { limits: { x: [-20, 50], y: [-15, 15], z: [-35, 20] }, torque: 110, hz: 5 },
};

const DEG = Math.PI / 180;

function kind(name: SegmentName): string {
  return name.replace(/[LR]$/, "");
}

export function jointOf(name: SegmentName, side: number): JointSpec & { readonly radians: Limits } {
  const spec = SPEC[kind(name)];
  if (!spec) throw new Error(`no joint for ${name}`);
  const flip = (r: Range): Range =>
    side < 0 ? [-r[1] * DEG, -r[0] * DEG] : [r[0] * DEG, r[1] * DEG];
  return {
    ...spec,
    radians: {
      x: [spec.limits.x[0] * DEG, spec.limits.x[1] * DEG],
      y: flip(spec.limits.y),
      z: flip(spec.limits.z),
    },
  };
}

export type JointAngles = Partial<
  Record<SegmentName, { readonly x?: number; readonly y?: number; readonly z?: number }>
>;

export function targetOf(
  name: SegmentName,
  side: number,
  angles: JointAngles,
): { x: number; y: number; z: number } {
  const j = jointOf(name, side);
  const a = angles[name] ?? {};
  const m = side < 0 ? -1 : 1;
  const keep = (v: number, r: Range): number =>
    Math.min(r[1] - 2 * DEG, Math.max(r[0] + 2 * DEG, v));
  return {
    x: keep((a.x ?? 0) * DEG, j.radians.x),
    y: keep((a.y ?? 0) * DEG * m, j.radians.y),
    z: keep((a.z ?? 0) * DEG * m, j.radians.z),
  };
}
