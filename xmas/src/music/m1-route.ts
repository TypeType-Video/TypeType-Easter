import { STEP } from "./m1-score";

const PHRASE = 32;
const BAR = 16;
const MARKS = 16;

export type Route = {
  take(t: number): number;
  readonly played: number;
  readonly pass: number;
  hold(from: number, to: number): void;
  leave(to: number, then?: readonly [number, number]): void;
  where(t: number): number;
  left(t: number, bar: number): number;
};

type Mark = { readonly t: number; readonly pos: number };
type Span = { readonly from: number; readonly to: number };
type Walk = {
  pos: number;
  played: number;
  pass: number;
  held: Span | null;
  exit: number | null;
  after: Span | null;
};

export function createRoute(from: number, t0: number): Route {
  const state: Walk = { pos: from, played: 0, pass: 0, held: null, exit: null, after: null };
  const marks: Mark[] = [{ t: t0, pos: from }];
  function jump(t: number, to: number): void {
    state.pos = to;
    marks.push({ t, pos: to });
    if (marks.length > MARKS) marks.shift();
  }
  return {
    take(t) {
      const start = state.held ? state.held.from * BAR : 0;
      if (state.exit !== null && (state.pos - start) % PHRASE === 0) {
        jump(t, state.exit * BAR);
        state.held = state.after;
        state.pass = 0;
        state.exit = null;
        state.after = null;
      } else if (state.held && state.pos >= state.held.to * BAR) {
        jump(t, state.held.from * BAR);
        state.pass += 1;
      }
      const now = state.pos;
      state.pos += 1;
      state.played += 1;
      return now;
    },
    get played() {
      return state.played;
    },
    get pass() {
      return state.pass;
    },
    hold(a, b) {
      state.held = { from: a, to: b };
      state.pass = 0;
    },
    leave(to, then) {
      state.exit = to;
      state.after = then ? { from: then[0], to: then[1] } : null;
    },
    where(t) {
      const first = marks[0] ?? { t: t0, pos: from };
      const mark = marks.reduce<Mark>((found, m) => (m.t <= t ? m : found), first);
      return mark.pos + (t - mark.t) / STEP;
    },
    left(t, bar) {
      const last = marks.at(-1) ?? { t: t0, pos: from };
      const goal = bar * BAR;
      if (state.exit === null) return last.t - t + (goal - last.pos) * STEP;
      const start = state.held ? state.held.from * BAR : 0;
      const wait = (PHRASE - ((state.pos - start) % PHRASE)) % PHRASE;
      return last.t - t + (state.pos - last.pos + wait + goal - state.exit * BAR) * STEP;
    },
  };
}
