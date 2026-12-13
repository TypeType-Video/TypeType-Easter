import type { Pose } from "./body-cortex";

const TURNS = 5;
const SETTLES = 14;

type Steady = { heading: number; lift: number; sway: number; tilt: number; roll: number };

export function createSteady(): (pose: Pose, dt: number) => Steady {
  const state: { held: Steady | null } = { held: null };
  return ({ motion, heading, roll, tilt }, dt) => {
    const to = {
      heading,
      lift: motion.lift,
      sway: motion.sway,
      tilt: motion.bend + tilt,
      roll: motion.roll + roll,
    };
    state.held ??= to;
    const { held } = state;
    const near = 1 - Math.exp(-SETTLES * dt);
    held.heading += (to.heading - held.heading) * (1 - Math.exp(-TURNS * dt));
    held.lift += (to.lift - held.lift) * near;
    held.sway += (to.sway - held.sway) * near;
    held.tilt += (to.tilt - held.tilt) * near;
    held.roll += (to.roll - held.roll) * near;
    return held;
  };
}
