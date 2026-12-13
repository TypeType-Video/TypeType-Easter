const STAND = 1.62;
const GRAVITY = 3;
const DRAG = 0.44;
const LEAP = 5.4;
const DROP = 2.5;
const BRACE = 12;
const MAX_DIP = 0.4;
const SPRING = 4;
const FOLLOW = 10;

export type Leap = {
  readonly feet: number;
  readonly flying: boolean;
  plant(eye: number, feet: number): void;
  update(dt: number, under: number, jump: boolean): number;
};

export function createLeap(): Leap {
  const state = {
    feet: 0,
    falling: 0,
    flying: false,
    dip: 0,
    dipSpeed: 0,
    sinking: 0,
    brace: BRACE,
    stand: 0,
    standSpeed: 0,
    queued: false,
  };
  function leave(speed: number): void {
    state.flying = true;
    state.stand -= state.dip;
    state.feet = state.stand - STAND;
    state.falling = speed;
    state.dip = 0;
    state.dipSpeed = 0;
    state.sinking = 0;
  }
  function fall(dt: number, under: number): void {
    state.falling -= (GRAVITY + DRAG * state.falling * Math.abs(state.falling)) * dt;
    state.feet += state.falling * dt;
    if (state.feet > under || state.falling > 0) return;
    state.sinking = Math.max(0, -state.falling);
    state.dip += under - state.feet - state.sinking * dt;
    state.stand = under + STAND;
    state.brace = Math.max(
      BRACE,
      (state.sinking * state.sinking) / (2 * Math.max(0.05, MAX_DIP - state.dip)),
    );
    state.standSpeed = 0;
    state.flying = false;
  }
  function settle(dt: number): void {
    if (state.sinking > 0) {
      state.dip += state.sinking * dt;
      state.sinking = Math.max(0, state.sinking - state.brace * dt);
      state.dipSpeed = 0;
      return;
    }
    state.dipSpeed -= (SPRING * SPRING * state.dip + 2 * SPRING * state.dipSpeed) * dt;
    state.dip += state.dipSpeed * dt;
  }
  return {
    get feet() {
      return state.feet;
    },
    get flying() {
      return state.flying;
    },
    plant(eye, feet) {
      state.feet = feet;
      state.flying = false;
      state.stand = eye;
      state.standSpeed = 0;
    },
    update(dt, under, jump) {
      if (!state.flying && jump) state.queued = true;
      if (!state.flying && state.queued && state.sinking === 0) {
        state.queued = false;
        leave(LEAP);
      } else if (!state.flying && (state.feet - under) / dt > DROP)
        leave(Math.min(0, state.standSpeed - (state.sinking > 0 ? state.sinking : state.dipSpeed)));
      if (state.flying) fall(dt, under);
      if (!state.flying) state.feet = under;
      settle(dt);
      if (state.flying) {
        state.stand = state.feet + STAND;
        state.standSpeed = state.falling;
      } else {
        state.standSpeed +=
          (FOLLOW * FOLLOW * (state.feet + STAND - state.stand) - 2 * FOLLOW * state.standSpeed) *
          dt;
        state.stand += state.standSpeed * dt;
      }
      return state.stand - state.dip;
    },
  };
}
