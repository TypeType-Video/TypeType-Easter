import { rangeTo } from "../core/range";
import type { World } from "./world";

export function drawSparks({ sparks, dt, p }: World): void {
  for (const i of rangeTo(sparks.length - 1, 0, -1)) {
    const s = sparks[i];
    if (!s) continue;
    s.life -= dt;
    s.vy += 300 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.life <= 0) sparks.splice(i, 1);
    else p.rect(s.x, s.y, s.life > 0.4 ? 2 : 1, s.life > 0.4 ? 2 : 1, s.color);
  }
}
