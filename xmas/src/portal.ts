import { clamp, mix, smooth } from "./core/ease";
import { END, type Path } from "./path";
import { confineTo, type Gate, type Lane, OUTER, type Point } from "./portal-gate";
import type { Room } from "./room";
import { HALF } from "./room-size";
import type { Obstacle } from "./rubble";
import type { Walker } from "./walk";
import type { Zen } from "./zen";

const ROOM_FOV = 66;
const HALL_FOV = 72;
const LEVER_SECONDS = 0.3;
const SWING_SECONDS = 1.3;
const CLOSE_SECONDS = 1.1;
const CLOSE_AFTER = 2.6;
const REACH = 1.5;
const RATTLE = 9;
const AGAIN = 2.2;
const GIVES = 0.8;
const ROOM_EXPOSURE = 0.74;
const HALL_EXPOSURE = 0.95;
const CROUCH_EYE = 1.3;
const STAND_EYE = 1.65;
const RISE_OVER = 2.2;

export type Look = { yaw: number; pitch: number };
type View = { fov: number; exposure: number; eye: number };

export type Portal = {
  readonly pace: number;
  readonly waiting: boolean;
  unlock(): void;
  confine(walker: Walker, previous: Point): void;
  obstruct(obstacles: Obstacle[]): void;
  bound(lane: Lane): void;
  update(dt: number, walker: Walker, look: Look, pressed: boolean, audio: Zen | null): View;
};

export function createPortal(room: Room, path: Path): Portal {
  const state: Gate & { elapsed: number; arrived: boolean; pace: number; locked: boolean } = {
    phase: "closed",
    elapsed: 0,
    swing: 0,
    arrived: false,
    pace: 0.5,
    locked: true,
    stones: [],
    lane: {
      centerX: path.centerX,
      halfWidth: path.halfWidth,
      near: Number.POSITIVE_INFINITY,
      far: END + 0.35,
    },
  };

  const aimed = (walker: Walker, look: Look): boolean => {
    const dx = -walker.x;
    const dz = -HALF - walker.z;
    const distance = Math.hypot(dx, dz);
    return distance < REACH && (Math.sin(look.yaw) * dx - Math.cos(look.yaw) * dz) / distance > 0.7;
  };

  const rattle = (dt: number, audio: Zen | null): void => {
    const before = state.elapsed;
    state.elapsed += dt;
    const pull = Math.max(0, Math.sin(state.elapsed * RATTLE)) * Math.exp(-(state.elapsed % AGAIN));
    room.lever(pull);
    room.door(0.012 * pull);
    if (Math.floor(state.elapsed / AGAIN) > Math.floor(before / AGAIN)) audio?.play("creak", 0.25);
    if (state.locked || state.elapsed < GIVES) return;
    state.phase = "opening";
    state.elapsed = 0;
    audio?.play("open");
  };
  const view: View = { fov: ROOM_FOV, exposure: ROOM_EXPOSURE, eye: CROUCH_EYE };
  return {
    confine(walker, previous) {
      confineTo(state, walker, previous);
    },
    get pace() {
      return state.pace;
    },
    get waiting() {
      return state.phase === "stuck";
    },
    unlock() {
      state.locked = false;
    },
    obstruct(obstacles) {
      state.stones = obstacles;
    },
    bound(next) {
      state.lane = next;
    },
    update(dt, walker, look, pressed, audio) {
      if (state.phase === "closed" && pressed && aimed(walker, look)) {
        state.phase = state.locked ? "stuck" : "opening";
        state.elapsed = 0;
        audio?.play(state.locked ? "creak" : "open", state.locked ? 0.35 : 1);
      } else if (state.phase === "stuck") {
        rattle(dt, audio);
      } else if (state.phase === "open" && pressed && aimed(walker, look)) {
        state.phase = "closing";
        state.elapsed = 0;
        audio?.play("creak", 0.5);
      } else if (state.phase === "opening") {
        state.elapsed += dt;
        room.lever(
          clamp(
            Math.min(1, state.elapsed / LEVER_SECONDS) -
              Math.max(0, (state.elapsed - LEVER_SECONDS - SWING_SECONDS * 0.5) / LEVER_SECONDS),
            0,
            1,
          ),
        );
        const t = clamp((state.elapsed - LEVER_SECONDS) / SWING_SECONDS, 0, 1);
        state.swing = 1 - (1 - t) ** 3;
        room.door(state.swing);
        if (t >= 1) state.phase = "open";
      } else if (state.phase === "open" && walker.z < OUTER - CLOSE_AFTER) {
        state.phase = "closing";
        state.elapsed = 0;
        audio?.play("creak", 0.5);
      } else if (state.phase === "closing") {
        state.elapsed += dt;
        const t = clamp(state.elapsed / CLOSE_SECONDS, 0, 1);
        state.swing = 1 - t * t;
        room.door(state.swing);
        if (t >= 1) {
          state.phase = walker.z < OUTER ? "shut" : "closed";
          audio?.play("close", 0.8);
        }
      }

      const near = smooth(clamp((0.35 - walker.z) / (0.35 + HALF), 0, 1));
      const out = smooth(clamp((OUTER - walker.z) / RISE_OVER, 0, 1));
      if (!state.arrived && walker.z < OUTER - 0.05) {
        state.arrived = true;
        audio?.arrive();
      }
      state.pace = mix(0.5, 1, out);
      const doorway = state.phase === "shut" ? 0 : state.swing;
      audio?.open(clamp(0.25 * doorway + 0.15 * near * doorway + 0.6 * out, 0, 1));
      view.fov = mix(ROOM_FOV, HALL_FOV, out);
      view.exposure = mix(ROOM_EXPOSURE, HALL_EXPOSURE, out);
      view.eye = mix(CROUCH_EYE, STAND_EYE, out);
      return view;
    },
  };
}
