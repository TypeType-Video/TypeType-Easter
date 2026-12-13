import { HALF } from "./race-hall";
import type { Kind } from "./race-prop-models";

export type Spot = [Kind, number, number, number, number];

export function bay(kind: number, side: number, z: number, rnd: () => number): Spot[] {
  const wall = side * (HALF - 0.45);
  const facing = -side * (Math.PI / 2);
  switch (kind) {
    case 0:
      return [
        ["trolley", wall, 0, z, 0],
        ["tool", wall - 0.08, 0.945, z - 0.2, 0.3],
        ["tool", wall + 0.06, 0.945, z + 0.05, -0.2],
        ["tool", wall, 0.945, z + 0.25, 1.2],
      ];
    case 1:
      return [
        ["stretcher", side * (HALF - 0.5), 0, z, 0],
        ["pillow", side * (HALF - 0.5), 0.925, z - 0.68, 0.1],
      ];
    case 2: {
      const row: Spot[] = [0, 1, 2, 3].map((k) => [
        "seat",
        side * (HALF - 0.32),
        0,
        z + k * 0.56,
        facing,
      ]);
      return [
        ...row,
        ["files", side * (HALF - 0.32), 0.505, z + 0.56, 0.4],
        ["plant", side * (HALF - 0.32), 0, z + 2.5, 0],
      ];
    }
    case 3:
      return [
        ["box", wall, 0, z, 0.1],
        ["box", wall, 0, z + 0.46, -0.05],
        ["box", wall, 0.34, z + 0.22, 0.2],
        ["sign", wall - side * 0.9, 0, z + 1.4, 0.5],
      ];
    case 4:
      return [
        ["yellowBin", side * (HALF - 0.25), 0, z, 0],
        ["greyBin", side * (HALF - 0.25), 0, z + 0.45, 0],
        ["sign", side * (HALF - 1.1), 0, z + 0.2, rnd() * 3],
      ];
    case 5:
      return [
        ["linen", wall, 0, z, 0],
        ["box", wall, 0, z + 0.8, 0.3],
      ];
    case 6:
      return [
        ["drip", side * (HALF - 0.35), 0, z, 0],
        ["drip", side * (HALF - 0.35), 0, z + 2.2, 0.5],
      ];
    case 7:
      return [
        ["trolley", (rnd() - 0.5) * 0.8, 0, z, (rnd() - 0.5) * 0.6],
        ["tool", 0, 0.945, z, 0.4],
        ["tool", 0.05, 0.945, z + 0.2, 2],
      ];
    default:
      return [
        ["sign", (rnd() - 0.5) * 1.2, 0, z, rnd() * 3],
        ["files", (rnd() - 0.5) * 1.6, 0, z + 1.2, rnd() * 3],
        ["box", side * (HALF - 0.4), 0, z + 2, 0.3],
      ];
  }
}
