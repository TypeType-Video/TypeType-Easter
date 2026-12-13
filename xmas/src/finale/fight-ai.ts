import { type Fighter, FLOOR, type Pad, type Pill } from "./fight-moves";

export type Brain = { think(me: Fighter, foe: Fighter, pills: readonly Pill[], dt: number): Pad };

const SKILL = 0.3;

function blank(): Pad {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    punch: false,
    kick: false,
    special: false,
  };
}

function clear(pad: Pad): Pad {
  pad.left = false;
  pad.right = false;
  pad.up = false;
  pad.down = false;
  pad.punch = false;
  pad.kick = false;
  pad.special = false;
  return pad;
}

function lean(pad: Pad, toward: number, forward: boolean): void {
  pad.left = forward ? toward < 0 : toward > 0;
  pad.right = forward ? toward > 0 : toward < 0;
}

function plan(pad: Pad, me: Fighter, foe: Fighter, coming: boolean, toward: number): void {
  const gap = Math.abs(foe.x - me.x);
  const r = Math.random();
  clear(pad);
  if (coming && r < SKILL + 0.2) {
    if (r < 0.5) pad.up = true;
    else lean(pad, toward, false);
  } else if (foe.move && gap < 58 && r < SKILL) {
    lean(pad, toward, false);
    pad.down = foe.move === "sweep";
  } else if (gap > 120) {
    if (me.cool === 0 && r < 0.3) pad.special = true;
    else lean(pad, toward, true);
  } else if (gap > 50) {
    if (r < 0.1) {
      pad.up = true;
      lean(pad, toward, true);
    } else if (r < 0.18 && me.cool === 0) pad.special = true;
    else lean(pad, toward, true);
  } else if (r < 0.32) pad.punch = true;
  else if (r < 0.55) pad.kick = true;
  else if (r < 0.68) {
    pad.kick = true;
    pad.down = true;
  } else {
    lean(pad, toward, false);
    pad.down = r >= 0.8;
  }
}

export function createBrain(): Brain {
  const state = { wait: 0, hold: 0 };
  const intent = blank();
  const out = blank();
  const pounce = blank();
  pounce.kick = true;
  return {
    think(me, foe, pills, dt) {
      state.wait -= dt;
      state.hold -= dt;
      const toward = foe.x > me.x ? 1 : -1;
      const gap = Math.abs(foe.x - me.x);
      const coming = pills.some(
        (p) =>
          p.owner !== me && Math.sign(me.x - p.x) === Math.sign(p.vx) && Math.abs(me.x - p.x) < 70,
      );
      if (state.wait <= 0) {
        state.wait = 0.16 + Math.random() * 0.2;
        plan(intent, me, foe, coming, toward);
        state.hold = 0.12;
      }
      Object.assign(out, intent);
      if (state.hold < 0.1) {
        intent.punch = false;
        intent.kick = false;
        intent.special = false;
        intent.up = false;
      }
      if (me.y < FLOOR && foe.y >= FLOOR && gap < 48 && Math.random() < dt * 8) return pounce;
      return out;
    },
  };
}
