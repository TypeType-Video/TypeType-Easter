const PERIOD = 1000 / 60;
const EARLY = 3;

const state = { next: 0 };

export function due(now: number): boolean {
  if (now < state.next - EARLY) return false;
  state.next = Math.max(state.next + PERIOD, now - PERIOD + EARLY);
  return true;
}
