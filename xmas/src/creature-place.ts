import type { Random } from "./core/random";
import { indices } from "./core/range";
import { type Centipede, GAP, LINKS, type Roach } from "./creature-draw";
import { type Body, move, type Surface } from "./surface";
import { lay, type Trail } from "./trail";

export type Placement = {
  roach(r: Roach, vp: number): void;
  centipede(c: Centipede, vp: number): void;
};

export function createPlacement(surface: Surface, random: Random): Placement {
  const metres = surface.step;
  function around(centre: number, spread: number): number {
    return centre + (random() - 0.5) * 2 * spread;
  }
  function ahead(vp: number, near: number, far: number, front: number): number {
    const sign = random() < front ? 1 : -1;
    return Math.min(
      surface.last,
      Math.max(surface.first, vp + (sign * (near + random() * (far - near))) / metres),
    );
  }

  function settle(b: Body & { trail?: Trail }, length: number): void {
    const heading = b.heading;
    b.heading = heading + Math.PI;
    for (const _ of indices(0, length / 0.01)) move(surface, b, 0.01);
    b.heading = heading;
    if (b.trail) b.trail.points.length = b.trail.normals.length = 0;
    for (const _ of indices(0, length / 0.01)) {
      move(surface, b, 0.01);
      if (b.trail) lay(b.trail, b.position, b.normal, 0.004);
    }
  }
  function roach(r: Roach, vp: number): void {
    r.u = random() * surface.sides;
    r.v = ahead(vp, 1.6, 7, 0.65);
    r.heading = random() * Math.PI * 2;
    r.rest = random() * 3;
    move(surface, r, 0);
  }
  function centipede(c: Centipede, vp: number): void {
    c.u = around(random() < 0.5 ? surface.sides * 0.25 : surface.sides * 0.75, surface.sides * 0.1);
    c.v = ahead(vp, 2.5, 6, 0.7);
    c.heading = c.v > vp ? -Math.PI / 2 : Math.PI / 2;
    settle(c, LINKS * GAP + 0.1);
  }
  return { roach, centipede };
}
