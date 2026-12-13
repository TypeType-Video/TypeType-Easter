import type { Pose } from "./body-cortex";
import { type BodyRun, headingAlong } from "./body-run";
import { settle } from "./core/ease";
import { indices } from "./core/range";
import { stepWalker } from "./walk";

const PACE = 0.06;
const LIT = 0.6;
const FULL = 0.3;

function alongBlood({ capillary, sinusoid }: BodyRun["parts"], z: number): number {
  return headingAlong(
    (at) => (at > sinusoid.start ? capillary.centerX(at) : sinusoid.centerX(at)),
    z,
  );
}

function sight(run: BodyRun, heading: number, y: number): number {
  const { capillary, sinusoid } = run.parts;
  const { walker, look } = run;
  const turn = heading + look.yaw;
  const flat = Math.cos(look.pitch);
  for (const step of indices(1, Math.ceil(LIT / PACE))) {
    const far = step * PACE;
    const z = walker.z - Math.cos(turn) * flat * far;
    const dx = walker.x + Math.sin(turn) * flat * far;
    const dy = y + Math.sin(look.pitch) * far;
    const inside = z > sinusoid.start ? capillary : sinusoid;
    const off = Math.hypot(dx - inside.centerX(z), dy - inside.centerY(z));
    if (off > inside.centerY(z) - inside.floorY(z)) return far;
  }
  return LIT;
}

export function inLiver(run: BodyRun, dt: number, pushing: boolean): Pose {
  const { parts, walker, input, state, live } = run;
  const { sinusoid, capillary, liver, pump } = parts;
  const heading = alongBlood(parts, walker.z);
  const inVessel = walker.z > sinusoid.start;
  const arms = inVessel ? run.arms.seep : run.arms.grip;
  const motion = arms.update(dt, pushing, true, 0, input.run);
  run.idle(arms, dt);
  stepWalker(walker, input, heading, dt * motion.pace * 1.6, false);
  const l = liver.update(dt, walker, live.beat, input.back);
  state.dark = l.dark;
  state.squeezed = 0;
  state.pinned = false;
  if (l.done) {
    live.zone = "heart";
    pump.join(l.eyeY);
  }
  const floor = l.eyeY - (walker.z > sinusoid.start ? capillary : sinusoid).floorY(walker.z);
  return {
    motion,
    heading,
    y: l.eyeY,
    roll: 0.06,
    tilt: 0,
    gap: Math.min(floor, (sight(run, heading, l.eyeY) / LIT) * FULL),
  };
}

export function inHeart(run: BodyRun, dt: number, pushing: boolean): Pose {
  const { parts, walker, input, state, live } = run;
  const arms = walker.z > parts.heart.start ? run.arms.drift : run.arms.cling;
  const motion = arms.update(dt, pushing && !state.pinned, true, 0, input.run);
  run.idle(arms, dt);
  const heading = walker.z > parts.heart.start ? headingAlong(parts.vein.centerX, walker.z) : 0;
  stepWalker(walker, input, heading, dt * motion.pace * 1.4, false);
  const h = parts.pump.update(dt, walker, live.beat, input.back);
  state.dark = h.dark;
  parts.cortex.update(state.time, settle(2 * parts.vein.progress(walker.z)), 0);
  state.pinned = h.crushed;
  state.open = live.beat.mitral;
  if (h.done) {
    live.zone = "cortex";
    run.legs.joinCortex(h.eyeY);
  }
  return { motion, heading, y: h.eyeY, roll: 0.05, tilt: 0, gap: h.gap };
}
