import * as THREE from "three";
import { indices } from "../core/range";

const TW = 128;
const TH = 512;
export const TX = 64;
export const TZ = 150;
export function makeTrail() {
  const data = new Uint8Array(TW * TH);
  const tex = new THREE.DataTexture(data, TW, TH, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return {
    tex,
    rub(x: number, z: number, r: number, v: number): void {
      const cx = ((x + TX / 2) / TX) * TW;
      const cz = (-z / TZ) * TH;
      const rx = (r / TX) * TW;
      const rz = (r / TZ) * TH;
      const live = { touched: false };
      for (const j of indices(Math.max(0, Math.floor(cz - rz)), Math.min(TH - 1, cz + rz) + 1))
        for (const i of indices(Math.max(0, Math.floor(cx - rx)), Math.min(TW - 1, cx + rx) + 1)) {
          const d = Math.hypot((i + 0.5 - cx) / rx, (j + 0.5 - cz) / rz);
          const want = Math.round(255 * v * Math.min(1, Math.max(0, 1.25 - d * 1.25)));
          const k = j * TW + i;
          if (want > (data[k] ?? 0)) {
            data[k] = want;
            live.touched = true;
          }
        }
      if (live.touched) tex.needsUpdate = true;
    },
  };
}
