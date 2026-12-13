import { indices } from "../core/range";
import type { Whirl } from "../zones/whirl";
import { ACROSS, ALONG, type Grid } from "./grid";

const turned = { x: 0, z: 0 };

export function fill(data: Float32Array, grid: Grid, whirl: Whirl): void {
  const turning = whirl.strength > 0;
  for (const j of indices(0, ALONG)) {
    const z = grid.near - ((j + 0.5) / ALONG) * grid.long;
    for (const i of indices(0, ACROSS)) {
      const k = j * ACROSS + i;
      const x = (grid.left[j] ?? 0) + ((i + 0.5) / ACROSS) * (grid.width[j] ?? 1);
      if (turning) whirl.twist(x, z, turned);
      data[k * 4] = (grid.high[k] ?? 0) + (turning ? whirl.dip(x, z) : 0);
      data[k * 4 + 1] = grid.rise[k] ?? 0;
      data[k * 4 + 2] = (grid.carriedX[k] ?? 0) + turned.x;
      data[k * 4 + 3] = (grid.carriedZ[k] ?? 0) + turned.z;
    }
  }
}
