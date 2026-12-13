import { ammo } from "./ammo";
import { type Cut, createCuts, cut } from "./cuts";
import type { createLights } from "./lights";
import type { Moment } from "./moment";
import { type Spot, turnOf, where } from "./path";
import { clearance, type Steer } from "./player";
import { things } from "./score";
import { SIGHT, type Thing } from "./thing";
import { BAR } from "./time";

const ARM = 8;

function corners(wide: number): Cut {
  return cut(
    76,
    (p, middle) => {
      const far = 20 + wide * 5;
      const start = (length: number, side: number): number =>
        side > 0 ? middle + far - length : middle - far;
      for (const [grow, ink] of [
        [1, "#0c0a0f"],
        [0, "#f1ede2"],
      ] as const)
        for (const x of [-1, 1])
          for (const y of [-1, 1]) {
            const long = ARM + grow * 2;
            const thin = 2 + grow * 2;
            p.rect(start(ARM, x) - grow, start(2, y) - grow, long, thin, ink);
            p.rect(start(2, x) - grow, start(ARM, y) - grow, thin, long, ink);
          }
    },
    true,
    0.032,
  );
}

const flying = things.filter((o) => o.kind === "shell" || o.kind === "hang");

function shownFrom(o: Thing): number {
  return o.kind === "shell" ? o.fire - SIGHT : o.fire;
}

function closing(o: Thing, t: number): number {
  return (o.kind === "shell" ? t - o.fire + SIGHT * 0.5 : BAR * 1.1 - o.pass + t) / 0.12;
}

export function createFlight(lights: ReturnType<typeof createLights>) {
  const cuts = createCuts(90);
  const frames = [2, 1, 0].map(corners);
  const spot: Spot = { x: 0, y: 0, z: 0, k: 0 };
  return {
    group: cuts.group,
    draw({ t, after }: Moment, me: Steer): void {
      cuts.begin();
      const marked = { little: false };
      for (const o of after < 0 ? flying : []) {
        if (shownFrom(o) > t || o.pass < t - 0.25) continue;
        where(o, t, spot);
        if ((o.kind === "hang" && spot.k < 0.02) || spot.z > -0.6) continue;
        cuts.put(ammo(o, t), spot.x, spot.y, spot.z, turnOf(o, t));
        lights.carry(o, spot);
        const near = closing(o, t);
        const threat = near > 0 && spot.z < -4 && clearance(o, me.x, me.y) < 0.05;
        if (!threat || (o.who && marked.little)) continue;
        const frame = frames[Math.min(2, Math.floor(near * 2))];
        if (frame) cuts.put(frame, spot.x, spot.y, spot.z + 0.12, 0);
        if (o.who) marked.little = true;
      }
    },
  };
}
