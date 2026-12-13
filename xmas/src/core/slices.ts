import { HOSTED } from "./host";

export type Work<T> = Generator<undefined, T, undefined>;

export const PACE = { opening: 32, waiting: 24, playing: 5 } as const;

const LATE = 9;
const SLOWEST = 50;
const REST = 3;

const state: { until: number; pace: number; held: boolean } = {
  until: 0,
  pace: HOSTED ? PACE.waiting : PACE.opening,
  held: false,
};
const rhythm = { last: 0, usual: 17, rest: 0, worked: false };
const waiting: (() => void)[] = [];
const hidden = new MessageChannel();

function open(): void {
  const next = waiting.shift();
  if (!next) return;
  state.until = performance.now() + state.pace;
  next();
}

function everyFrame(now: number): void {
  requestAnimationFrame(everyFrame);
  const spent = now - rhythm.last;
  rhythm.last = now;
  const tired = rhythm.worked && calm() && spent > rhythm.usual + LATE;
  if (!rhythm.worked) rhythm.usual += (Math.min(spent, SLOWEST) - rhythm.usual) * 0.1;
  rhythm.rest = tired ? REST : Math.max(0, rhythm.rest - 1);
  rhythm.worked = !state.held && rhythm.rest === 0 && waiting.length > 0;
  if (rhythm.worked) open();
}

function unwatched(): boolean {
  return document.hidden || rushed();
}

function unseen(): void {
  if (unwatched() && waiting.length > 0) hidden.port2.postMessage(null);
}

hidden.port1.onmessage = () => {
  if (unwatched()) open();
  unseen();
};
document.addEventListener("visibilitychange", unseen);
requestAnimationFrame(everyFrame);

export function pace(milliseconds: number, held = false): void {
  state.pace = milliseconds;
  state.held = held;
}

export function rushed(): boolean {
  return state.pace === PACE.opening;
}

export async function inTurn<T>(
  items: readonly T[],
  work: (item: T) => Promise<void>,
): Promise<void> {
  if (rushed()) await Promise.all(items.map(work));
  else for (const item of items) await work(item);
}

export function calm(): boolean {
  return state.pace === PACE.playing && !state.held;
}

export function nextTurn(): Promise<void> {
  return new Promise((done) => {
    waiting.push(done);
    unseen();
  });
}

export function breathe(): Promise<void> {
  return performance.now() < state.until ? Promise.resolve() : nextTurn();
}

export async function inSlices<T>(work: Work<T>): Promise<T> {
  const live = { step: work.next() };
  while (!live.step.done) {
    if (performance.now() >= state.until) await breathe();
    live.step = work.next();
  }
  return live.step.value;
}

export function atOnce<T>(work: Work<T>): T {
  const live = { step: work.next() };
  while (!live.step.done) live.step = work.next();
  return live.step.value;
}
