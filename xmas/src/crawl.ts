const STROKE = 0.75;
const SQUEEZED_STROKE = 1.5;
const REACH = 0.38;
const HURRIED_STROKE = 0.5;
const HURRIED_PULL = 1.35;

export type Motion = {
  pace: number;
  lift: number;
  bend: number;
  roll: number;
  sway: number;
  drag: number;
};

const STILL: Motion = { pace: 1, lift: 0, bend: 0, roll: 0, sway: 0, drag: 0 };

export type Crawl = {
  readonly active: boolean;
  update(dt: number, wants: boolean, active: boolean, squeeze: number, hurry?: boolean): Motion;
};

export function createCrawl(): Crawl {
  const state = { phase: 0, leading: 1, going: false, engaged: false, rush: 0 };
  return {
    get active() {
      return state.engaged;
    },
    update(dt, wants, active, squeeze, hurry = false) {
      const narrow = Math.max(0, squeeze);
      state.rush += ((hurry ? 1 : 0) - state.rush) * (1 - Math.exp(-4 * dt));
      state.engaged = active;
      if (!active) {
        state.going = false;
        return STILL;
      }
      if (wants && !state.going) {
        state.going = true;
        state.phase = 0;
      }
      const live = { pull: 0, lift: 0 };
      if (state.going) {
        const stroke = STROKE + (SQUEEZED_STROKE - STROKE) * narrow;
        state.phase += dt / (stroke + (HURRIED_STROKE - STROKE) * state.rush * (1 - narrow));
        if (state.phase >= 1) {
          state.leading = -state.leading;
          if (wants) state.phase -= 1;
          else {
            state.going = false;
            state.phase = 0;
          }
        }
        if (state.phase > REACH)
          live.pull = Math.sin((Math.PI * (state.phase - REACH)) / (1 - REACH)) ** 1.5;
        else live.lift = Math.sin((Math.PI * state.phase) / REACH);
      }
      const heave = 1 + 0.4 * state.rush;
      const quick = 1 + (STROKE / HURRIED_STROKE - 1) * state.rush * (1 - narrow);
      return {
        pace: state.going
          ? 0.2 *
            (0.22 + 1.75 * live.pull) *
            (1 - 0.35 * narrow) *
            quick *
            (1 + (HURRIED_PULL - 1) * state.rush)
          : 0,
        lift: (0.025 * live.lift - 0.022 * live.pull) * heave,
        bend: (0.035 * live.lift - 0.06 * live.pull) * heave,
        roll: state.leading * 0.05 * live.pull,
        sway: state.leading * 0.035 * live.pull,
        drag: live.pull,
      };
    },
  };
}

const STOOPED_PACE = 0.4;

export function stooped(motion: Motion, up: number): Motion {
  if (up <= 0) return motion;
  const down = 1 - up;
  return {
    pace: motion.pace * down + STOOPED_PACE * up,
    lift: motion.lift * down,
    bend: motion.bend * down,
    roll: motion.roll * down,
    sway: motion.sway * down,
    drag: motion.drag * down,
  };
}
