import { clamp, smooth } from "./core/ease";
import { WALK, type Walker } from "./walk";

type Cue = "give" | null;

export type Posture = {
  lift: number;
  roll: number;
  bend: number;
  fov: number;
  pace: number;
  stride: number;
  canRun: boolean;
  effort: number;
  slump: number;
  crawling: number;
  rustle: number;
  dim: number;
  cue: Cue;
};

const HURRIED = 1.7;

export type Strain = {
  update(tight: number, walker: Walker, dt: number, hurry?: boolean): Posture;
};

export function createStrain(random: () => number = Math.random): Strain {
  const state = {
    fatigue: 0,
    breath: 0,
    pace: 1,
    give: 0,
    giveLength: 1,
    rest: 4,
    side: 1,
    lastTight: 0,
    rustle: 0,
  };

  const giving = (): number => {
    if (state.give <= 0) return 0;
    const t = 1 - state.give / state.giveLength;
    return t < 0.25 ? smooth(t / 0.25) : smooth(clamp((1 - t) / 0.75, 0, 1));
  };

  return {
    update(tight, walker, dt, hurry = false) {
      const moving = clamp(walker.moved / WALK.walkSpeed, 0, 1);
      const stepping = clamp(walker.moved / (WALK.walkSpeed * state.pace), 0, 1);
      state.fatigue = clamp(
        state.fatigue + dt * (tight * (0.035 + 0.06 * moving) - 0.03 * (1 - tight)),
        0,
        1,
      );
      const effort = clamp(tight * 0.65 + state.fatigue * 0.5, 0, 1);
      const live: { cue: Cue } = { cue: null };
      state.rest = Math.max(0, state.rest - dt);
      if (state.give > 0) state.give = Math.max(0, state.give - dt);
      else if (
        state.rest === 0 &&
        moving > 0.2 &&
        effort > 0.4 &&
        random() < dt * (effort - 0.35) * 1.4
      ) {
        state.giveLength = state.give = 1.1 + random() * 0.9;
        state.rest = state.giveLength + 2.2 + random() * 3;
        state.side = random() < 0.5 ? -1 : 1;
        state.fatigue = Math.max(0, state.fatigue - 0.06);
        live.cue = "give";
      }
      const slump = giving();
      const bending = Math.min(1, (Math.abs(tight - state.lastTight) / Math.max(dt, 1e-3)) * 1.5);
      state.lastTight = tight;
      state.rustle +=
        (Math.min(1, bending + 0.3 * tight * stepping) - state.rustle) * (1 - Math.exp(-6 * dt));
      state.breath += dt * Math.PI * 2 * (0.22 + 0.38 * effort + 0.2 * slump);
      const phase = walker.stridePhase * Math.PI;
      const reach = Math.abs(Math.sin(phase));
      const crawl = clamp((tight - 0.55) / 0.35, 0, 1);
      const hurried = hurry && tight >= 0.25 ? HURRIED : 1;
      state.pace =
        (1 - 0.6 * tight) *
        (1 - 0.45 * crawl * (1 - reach)) *
        (1 - 0.22 * state.fatigue) *
        (1 - 0.94 * slump) *
        hurried;
      return {
        lift:
          -Math.abs(Math.cos(phase)) * stepping * (0.05 - 0.012 * tight) +
          Math.sin(state.breath) * (0.002 + 0.005 * effort + 0.008 * slump) -
          crawl * 0.03 * (1 - reach) * stepping -
          0.045 * slump,
        roll:
          Math.sin(phase) * stepping * (0.006 + 0.05 * tight) +
          Math.sin(state.breath * 0.5) * 0.006 * effort +
          state.side * 0.035 * slump,
        bend:
          -0.11 * tight -
          0.035 * crawl * reach * moving +
          Math.sin(state.breath) * 0.008 * effort -
          0.16 * slump,
        fov: -9 * tight,
        pace: state.pace,
        stride: 1 - 0.45 * tight,
        canRun: tight < 0.25,
        effort,
        slump,
        crawling: crawl * stepping,
        rustle: state.rustle,
        dim: clamp((effort - 0.3) / 0.7, 0, 1) * 0.55 + slump * 0.2,
        cue: live.cue,
      };
    },
  };
}
