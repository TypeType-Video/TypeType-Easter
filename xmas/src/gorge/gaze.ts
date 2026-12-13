import * as THREE from "three";
import type { Moment } from "./moment";
import type { Steer } from "./player";
import { things } from "./score";
import type { Thing } from "./thing";

const STRAIGHT = 8;

function shellsOf(who: 0 | 1): readonly Thing[] {
  return things
    .filter((o) => o.kind === "shell" && o.who === who)
    .sort((a, b) => a.fire - b.fire || a.id - b.id);
}

const SHELLS = [shellsOf(0), shellsOf(1)] as const;

export function createGaze() {
  const looks = [new THREE.Vector3(), new THREE.Vector3()] as const;
  return {
    looks,
    draw(m: Moment, me: Steer, dt: number): void {
      const follow = 1 - Math.exp(-dt * 12);
      for (const who of [0, 1] as const) {
        const target = SHELLS[who].find((o) => o.fire > m.t - 0.05) ?? me;
        const look = looks[who];
        look.x += (target.x * 0.9 - look.x) * follow;
        look.y += (target.y * 0.9 - look.y) * follow;
        if (m.far < STRAIGHT) look.set(0, 0, 0);
      }
    },
  };
}
