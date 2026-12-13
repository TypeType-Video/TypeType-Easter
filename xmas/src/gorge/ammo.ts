import type { Draw } from "./brush";
import { type Cut, cut } from "./cuts";
import { bulb, scalpel, syringe } from "./draw-sharp";
import { bed, bottle, tray } from "./draw-ward";
import { drip, monitor } from "./draw-wired";
import { pick } from "./pick";
import type { Model, Thing } from "./thing";
import { finish } from "./wear";

type Kind = {
  size: number;
  scale: number;
  draw: Draw;
  frames: number;
  blood: number;
  glows: boolean;
};
const KIT: Record<Exclude<Model, "bed"> | "knife", Kind> = {
  ball: { size: 64, scale: 14, draw: bulb, frames: 2, blood: 0, glows: true },
  knife: { size: 60, scale: 13, draw: scalpel, frames: 1, blood: 0, glows: true },
  lamp: { size: 60, scale: 17, draw: syringe, frames: 4, blood: 1, glows: false },
  tray: { size: 48, scale: 17, draw: tray, frames: 1, blood: 3, glows: false },
  monitor: { size: 52, scale: 18, draw: monitor, frames: 4, blood: 1, glows: true },
  drip: { size: 68, scale: 16, draw: drip, frames: 4, blood: 0, glows: false },
  bottle: { size: 52, scale: 17, draw: bottle, frames: 1, blood: 2, glows: false },
};
const made = new Map<string, Cut[]>();
export function ammo(o: Thing, t = 0): Cut {
  const name = o.model === "ball" && o.who === 1 ? "knife" : o.model;
  const key = `${name}${o.r}${o.half}`;
  const at = (l: readonly Cut[]): Cut => pick(l, Math.floor(t * 9 + o.id) % l.length);
  const known = made.get(key);
  if (known) return at(known);
  const l = forge(o);
  made.set(key, l);
  return at(l);
}
function forge(o: Thing): Cut[] {
  if (o.model === "bed") {
    const px = o.r / 15;
    const half = Math.round((o.half + o.r) / px);
    const size = half * 2 + 12;
    return [
      cut(
        size,
        (p, c) => {
          bed(half)(p, c, 0);
          finish(p, size, 5, 2, 60);
        },
        false,
        px,
      ),
    ];
  }
  const k = KIT[o.model === "ball" && o.who === 1 ? "knife" : o.model];
  return Array.from({ length: k.frames }, (_, f) =>
    cut(
      k.size,
      (p, c) => {
        k.draw(p, c, f);
        finish(p, k.size, k.size + k.scale, k.blood, k.glows ? 0 : 24);
      },
      k.glows,
      (o.r * 1.1) / k.scale,
    ),
  );
}
