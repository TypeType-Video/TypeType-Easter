import type { Pose } from "./feast-folk-joints";
import { between, during, track } from "./feast-folk-keys";
import type { Guest, Role } from "./feast-folk-seats";
import { mishap } from "./feast-folk-spill";
import type { V } from "./feast-size";
import { ramp } from "./glsl";

type Act = (t: number, guest: Guest, spilt: number) => Partial<Pose>;

const REST_R: V = [-13, 7.4, 28];
const REST_L: V = [13, 4.6, 27];
const STILL: Pose = {
  lean: 0.06,
  sway: 0,
  nod: 0.06,
  turn: 0,
  tilt: 0,
  open: 0,
  lift: 0,
  right: REST_R,
  left: REST_L,
  flat: 0,
  pour: 0,
  show: 1,
  full: 1,
  toss: 0,
  hush: 0,
  glass: [0, 0, 0],
};

export const TOAST = 14.88;
export const CLINK = 6.2;

const toast: Act = (t) => {
  const now = t % TOAST;
  const clink = during(now, 4.2, 8.4, 1.3);
  const drink = during(now, 8.6, 12.4, 0.9);
  const merry = Math.max(0, Math.sin(now * 11)) * during(now, 6.4, 8.2, 0.4);
  return {
    lean: 0.05 + 0.14 * clink - 0.05 * drink,
    nod: 0.08 - 0.16 * clink - 0.2 * drink,
    open: merry * 0.8 + during(now, 9.2, 9.6, 0.2) * 0.3,
    right: track(now, TOAST, [
      [0, ...REST_R],
      [4, ...REST_R],
      [5.9, -1, 29, 40],
      [CLINK, 0, 28, 42.6],
      [6.5, -0.5, 28.6, 41.4],
      [7.7, -1, 29, 40],
      [9.3, -1, 40.5, 20.4],
      [11.6, -1, 41.5, 19.8],
      [13.6, ...REST_R],
    ]),
    pour: -1.15 * drink,
    full: 1 - 0.55 * (ramp(9.4, 11.6, now) + 1 - ramp(0, 3.4, now)),
  };
};

const eat: Act = (t) => {
  const now = t % 8.4;
  const chew = during(now, 3.6, 7.6, 0.3);
  return {
    lean: 0.1 + 0.16 * during(now, 0.2, 2.6, 0.8),
    nod: 0.2 * during(now, 0, 2.4, 0.8) + 0.04 + chew * 0.03 * Math.sin(now * 9),
    turn: -0.16 * during(now, 0.2, 2.4, 0.8) + 0.3 * during(now, 5, 7.8, 0.9),
    open:
      0.95 * during(now, 2.6, 3.5, 0.3) +
      0.8 * during(now, 4.3, 4.9, 0.25) +
      0.16 * chew * (1 + Math.sin(now * 9)),
    right: track(now, 8.4, [
      [0, -8, 12, 30],
      [1.3, -5, 15.6, 34],
      [1.7, -5, 15.4, 34],
      [3.1, -0.5, 41.4, 19.6],
      [3.7, -0.5, 41.8, 18.4],
      [4.2, -1, 38, 22],
      [4.6, -0.5, 41.8, 18.2],
      [5.2, -2, 34, 22],
      [7, -10, 10, 28],
    ]),
    flat: during(now, 0.4, 2.6, 0.8) * 0.8,
    show: ramp(1.5, 1.7, now) * (1 - 0.35 * ramp(3.5, 3.65, now) - 0.65 * ramp(4.6, 4.8, now)),
  };
};

const laugh: Act = (t, _, spilt) => {
  const now = t % 11.2;
  const fun = Math.max(during(now, 1.2, 4.8, 0.5), spilt > 1.6 && spilt < 7 ? 1 : 0);
  const shake = Math.sin(t * 17) * fun;
  const drink = during(now, 7.4, 10, 0.8) * (1 - ramp(0, 0.3, fun));
  const told: V = [13 + Math.sin(t * 2.3) * 3, 16 + Math.sin(t * 3.1) * 4, 30];
  const belly: V = [5, 8, 18];
  return {
    lean: 0.04 - 0.1 * fun,
    lift: 0.5 * shake,
    nod: 0.05 - 0.26 * fun - 0.16 * drink + 0.02 * shake,
    turn: 0.34 * Math.sin(t * 0.43) * (1 - fun),
    tilt: 0.1 * Math.sin(t * 0.9) * fun,
    open: fun * (0.75 + 0.3 * Math.sin(t * 17)) + 0.3 * Math.max(0, Math.sin(t * 8)) * (1 - drink),
    left: between(told, belly, fun),
    right: track(now, 11.2, [
      [0, ...REST_R],
      [7.2, ...REST_R],
      [8.2, -1, 40.5, 20.4],
      [9.4, -1, 41.2, 19.9],
      [10.8, ...REST_R],
    ]),
    pour: -1.1 * drink,
    full: 1 - 0.5 * (ramp(8.3, 9.6, now) + 1 - ramp(0, 3, now)),
  };
};

const spill: Act = (t, _, spilt) => mishap(t, spilt);

const ACTS: Readonly<Record<Role, Act>> = { toast, eat, laugh, spill };

export function act(guest: Guest, time: number, spilt: number): Pose {
  const t = time + guest.beat;
  const swing = Math.sin((t * Math.PI) / 1.86) * 0.022;
  const pose = { ...STILL, ...ACTS[guest.role](t, guest, spilt) };
  return {
    ...pose,
    sway: pose.sway + swing,
    tilt: pose.tilt - swing * 0.8,
    lift: pose.lift + 0.25 * Math.sin(t * 1.4),
    open: Math.max(0, pose.open),
  };
}
