import { mix, smoothstep } from "../core/ease";
import type { Walker } from "../walk";
import type { Intestine } from "./intestine";
import { INTESTINE_RADIUS } from "./intestine-shader";

const PASSABLE = 0.6;
const GLIDES = 0.9;
const LEVELS = 1.1;

type Gut = {
  eyeY: number;
  carried: boolean;
  squeezed: number;
  reflux: number;
  heading: number;
};

export type IntestinePlay = {
  enter(fromY: number, sliding: number): void;
  update(dt: number, walker: Walker): Gut;
};

export function createIntestinePlay(intestine: Intestine, refluxPoint: number): IntestinePlay {
  const state = { eyeY: 0, clock: 0, slide: 0 };
  const trigger = intestine.start - refluxPoint * intestine.length;
  return {
    enter(fromY, sliding) {
      state.slide = sliding;
      state.eyeY = fromY;
    },
    update(dt, walker) {
      state.clock += dt;
      state.slide *= Math.exp(-dt / GLIDES);
      walker.z -= state.slide * dt;
      const wave = intestine.update(state.clock, walker.z);
      const squeezed = Math.max(0, (PASSABLE - intestine.open(walker.z)) / PASSABLE);
      if (walker.z < trigger) intestine.startReflux(walker.z - 0.9);
      walker.z = Math.min(intestine.start - 0.15, walker.z);
      const k = intestine.open(walker.z);
      const lateral = Math.max(0, INTESTINE_RADIUS * k - 0.18);
      const cx = intestine.centerX(walker.z);
      walker.x = cx + Math.max(-lateral, Math.min(lateral, walker.x - cx));
      const floor = intestine.floorY(walker.z);
      const low = floor + Math.min(0.22, (intestine.ceilingY(walker.z) - floor) * 0.38);
      const target = mix(
        low,
        intestine.centerY(walker.z),
        smoothstep(intestine.end + LEVELS, intestine.end + 0.2, walker.z),
      );
      state.eyeY += (target - state.eyeY) * (1 - Math.exp(-7 * dt));
      state.eyeY = Math.max(
        floor + 0.03,
        Math.min(intestine.ceilingY(walker.z) - 0.03, state.eyeY),
      );
      const heading = Math.atan2(
        intestine.centerX(walker.z - 0.5) - intestine.centerX(walker.z + 0.5),
        1,
      );
      return {
        eyeY: state.eyeY,
        carried: false,
        squeezed,
        reflux: wave.reflux,
        heading,
      };
    },
  };
}
