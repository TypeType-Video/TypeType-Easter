import { smoothstep } from "../core/ease";
import type { Walker } from "../walk";
import { type Current, keepNear } from "./current";
import type { Beat } from "./heart";
import { FIRST_PUSH } from "./heart-play";
import type { Sinusoid } from "./sinusoid";
import type { Vessel } from "./vessel";

const FLOW = 0.3;
const EYE = 0.3;
const WAKE = 4;
const PULLED_FROM = 5.5;
const SLOWS = 3;
const EASES = 0.25;

type Liver = { eyeY: number; heading: number; dark: number; done: boolean };

export type LiverPlay = {
  enter(walker: Walker): void;
  arrive(walker: Walker, eye: number, thrown: number): void;
  update(dt: number, walker: Walker, beat: Beat, resisting: boolean): Liver;
};

export function createLiverPlay(
  sinusoid: Sinusoid,
  capillary: Vessel,
  current: Current,
): LiverPlay {
  const state = { eyeY: 0, clock: 0, woke: 0, thrown: 0 };
  const enter = (walker: Walker, z: number): void => {
    walker.z = z;
    walker.x = sinusoid.centerX(z);
    state.eyeY = sinusoid.floorY(z) + EYE;
    state.woke = state.clock;
    current.still();
  };
  return {
    enter(walker) {
      enter(walker, sinusoid.start - 0.6);
    },
    arrive(walker, eye, thrown) {
      const x = walker.x;
      enter(walker, walker.z);
      walker.x = x;
      state.eyeY = eye;
      state.thrown = thrown;
      state.woke = state.clock - WAKE;
    },
    update(dt, walker, beat, resisting) {
      state.clock += dt;
      if (walker.z > sinusoid.start) {
        state.thrown += (EASES - state.thrown) * (1 - Math.exp(-1.2 * dt));
        walker.z = Math.min(capillary.start - 0.2, walker.z - state.thrown * dt);
        const cx = capillary.centerX(walker.z);
        const reach = Math.max(0, capillary.radius(walker.z) - 0.25);
        walker.x = cx + Math.max(-reach, Math.min(reach, walker.x - cx));
        state.eyeY +=
          (capillary.floorY(walker.z) + Math.min(EYE, capillary.radius(walker.z)) - state.eyeY) *
          (1 - Math.exp(-6 * dt));
        return { eyeY: state.eyeY, heading: 0, dark: 0, done: false };
      }
      const pull = smoothstep(sinusoid.end + PULLED_FROM, sinusoid.end, walker.z);
      const goal = FLOW * (1 + 0.5 * pull) + FIRST_PUSH * pull * beat.inflow;
      current.toward(goal * (resisting ? 0.35 : 1), SLOWS, dt);
      walker.z -= current.speed * dt;
      keepNear(walker, sinusoid.centerX(walker.z), 0.32, dt);
      const target = sinusoid.floorY(walker.z) + EYE;
      state.eyeY += (target - state.eyeY) * (1 - Math.exp(-6 * dt));
      const heading = Math.atan2(
        sinusoid.centerX(walker.z - 0.5) - sinusoid.centerX(walker.z + 0.5),
        1,
      );
      const dark = 1 - Math.min(1, (state.clock - state.woke) / WAKE) ** 2;
      return {
        eyeY: state.eyeY,
        heading,
        dark,
        done: walker.z < sinusoid.end,
      };
    },
  };
}
