import { range } from "../core/range";
import type { Moment } from "./moment";
import { createPuffs } from "./puffs";

const PUFFS = range(0, 26).map((j) => ({ j, h: Math.abs(Math.sin(j * 12.9) * 43758.5) % 1 }));

export function createBurst() {
  const puffs = createPuffs();
  return {
    mesh: puffs.mesh,
    draw({ after }: Moment): void {
      puffs.mesh.visible = after >= 0;
      puffs.begin();
      for (const { j, h } of after >= 0 ? PUFFS : []) {
        const life = after * (1.6 + h);
        if (life > 2.4) continue;
        const far = 0.6 + 2 * h;
        puffs.add(
          Math.cos(j * 2.4) * far,
          Math.sin(j * 2.4) * far,
          -26 + (life % 1) * 30,
          1.1 + 2.2 * h,
          0.3 * (1 - after / 2),
          0.8 * Math.exp(-after * 3),
          0,
          h,
        );
      }
      puffs.end();
      puffs.u.uLight.value.set(0.139, 0.1075, 0.09);
    },
  };
}
