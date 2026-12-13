import { hash } from "./hash";
import { at, BAR } from "./time";

export const FIELD = 2.9;
export const PLANE = -2.2;
export const SIGHT = BAR / 2;

export type Model = "ball" | "lamp" | "tray" | "monitor" | "drip" | "bottle" | "bed";

export type Thing = {
  id: number;
  kind: "shell" | "fold" | "hand" | "hang";
  model: Model;
  fire: number;
  pass: number;
  x: number;
  y: number;
  r: number;
  half: number;
  angle: number;
  who: 0 | 1;
  aimed: boolean;
  flight: number;
  spin: number;
  hit: boolean;
  passed: boolean;
  line: number;
  dx: number;
  dy: number;
  arm: number;
};

export const SIZE: Readonly<Record<Model, number>> = {
  ball: 0.42,
  lamp: 0.46,
  tray: 0.46,
  monitor: 0.48,
  drip: 0.46,
  bottle: 0.44,
  bed: 0.46,
};

type Shot = { readonly t: number; readonly who: 0 | 1 };

export type Sheet = {
  readonly things: Thing[];
  readonly shots: Shot[];
  add(o: Partial<Thing> & { kind: Thing["kind"]; pass: number }): Thing;
  shoot(bar: number, step: number, o: Partial<Thing>): void;
  line(): number;
};

export function createSheet(): Sheet {
  const things: Thing[] = [];
  const shots: Shot[] = [];
  const state = { lines: 0 };
  const sheet: Sheet = {
    things,
    shots,
    add(o) {
      const id = things.length;
      const flight = o.flight ?? BAR;
      const made: Thing = {
        id,
        model: "ball",
        fire: o.pass - flight,
        x: 0,
        y: 0,
        r: 0.6,
        half: 0,
        angle: 0,
        who: 0,
        aimed: false,
        flight,
        spin: hash(id + 3),
        hit: false,
        passed: false,
        line: -1,
        dx: 0,
        dy: 0,
        arm: -1,
        ...o,
      };
      things.push(made);
      return made;
    },
    shoot(bar, step, o) {
      const thing = sheet.add({ kind: "shell", pass: at(bar, step), ...o });
      shots.push({ t: thing.fire, who: thing.who });
    },
    line() {
      state.lines += 1;
      return state.lines - 1;
    },
  };
  return sheet;
}
