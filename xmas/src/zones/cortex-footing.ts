import type { Cortex } from "./cortex";

const FOOT = 0.32;

export function cortexFooting(cortex: Cortex): (x: number, z: number) => number {
  const vesselTop = (x: number, z: number): number => {
    const live = { top: -Infinity };
    for (const b of cortex.bollards) {
      const dx = x - b.x;
      const dz = z - b.z;
      if (Math.abs(dx) > b.r || Math.abs(dz) > b.r) continue;
      const d2 = dx * dx + dz * dz;
      if (d2 < b.r * b.r) live.top = Math.max(live.top, b.top - b.r + Math.sqrt(b.r * b.r - d2));
    }
    return live.top;
  };
  const ground = (x: number, z: number): number =>
    Math.max(
      cortex.floorY(x, z),
      cortex.floorY(x + FOOT, z),
      cortex.floorY(x - FOOT, z),
      cortex.floorY(x, z + FOOT),
      cortex.floorY(x, z - FOOT),
      vesselTop(x, z),
    );
  return ground;
}
