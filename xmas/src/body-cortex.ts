import type { Crawl, Motion } from "./crawl";
import type { View } from "./view";
import { stepWalker, type Walker, type WalkInput } from "./walk";
import type { Cortex } from "./zones/cortex";
import { createCortexPlay } from "./zones/cortex-play";
import type { Current } from "./zones/current";
import type { Beat } from "./zones/heart";
import type { Vessel } from "./zones/vessel";

const HEALS = 1.4;
const CLEAR = 0.7;

export type Pose = {
  motion: Motion;
  heading: number;
  y: number;
  roll: number;
  tilt: number;
  gap: number;
};

type CortexState = { time: number; white: number; done: boolean; free: boolean };

export type CortexParts = {
  readonly cortex: Cortex;
  readonly artery: Vessel;
  readonly current: Current;
};

export type CortexArms = { rush: Crawl; kneel: Crawl };

type Context = {
  view: View;
  walker: Walker;
  input: WalkInput;
  look: { yaw: number; pitch: number };
  state: CortexState;
  idle(active: Crawl, dt: number): void;
};

export type CortexLegs = {
  onCortex(dt: number, pushing: boolean, beat: Beat): Pose;
  readonly onFoot: boolean;
  enterCortex(walker: Walker): void;
  joinCortex(eye: number): void;
};

export function createCortexLegs(
  parts: CortexParts,
  arms: CortexArms,
  context: Context,
): CortexLegs {
  const { cortex, artery } = parts;
  const { walker, input, look, state, idle } = context;
  const play = createCortexPlay(cortex, artery, parts.current);
  const before = { x: 0, z: 0 };
  const live = { holding: 0, healed: 0 };

  function onCortex(dt: number, pushing: boolean, beat: Beat): Pose {
    const crawling = play.stage === "artery";
    const hands = crawling ? arms.rush : arms.kneel;
    const motion = hands.update(dt, pushing, crawling || live.holding > 0.2, 0, input.run);
    idle(hands, dt);
    before.x = walker.x;
    before.z = walker.z;
    if (play.stage === "artery") stepWalker(walker, input, 0, dt * motion.pace, false);
    else if (play.stage === "walk")
      stepWalker(walker, input, look.yaw, dt * (1 - 0.7 * state.white), true);
    const c = play.update(dt, walker, before, input.jump, beat);
    live.holding = c.holding;
    state.free = c.stage === "walk";
    state.white = c.white;
    if (c.white >= 1) state.done = true;
    cortex.update(state.time, 1, c.near);
    const out = c.stage !== "artery" && walker.z < cortex.mouth.z - CLEAR;
    live.healed = out ? Math.min(1, live.healed + dt / HEALS) : 0;
    cortex.heal(live.healed);
    return { motion, heading: 0, y: c.eyeY, roll: c.roll, tilt: c.tilt, gap: c.gap };
  }

  return {
    onCortex,
    get onFoot() {
      return play.stage === "rise" || play.stage === "walk";
    },
    enterCortex(w) {
      play.enter(w);
    },
    joinCortex(eye) {
      play.join(eye);
    },
  };
}
