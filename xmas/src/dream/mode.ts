export type Mode =
  | "room"
  | "nursery"
  | "sink"
  | "pool"
  | "whirl"
  | "fall"
  | "tube"
  | "field"
  | "feast"
  | "end";

const SEA: ReadonlySet<Mode> = new Set(["sink", "pool", "whirl"]);

export function atSea(mode: Mode): boolean {
  return SEA.has(mode);
}

export type Live = {
  mode: Mode;
  t: number;
  s: number;
  x: number;
  sink: number;
  endT: number;
  placed: number;
  gap: number;
  sea: boolean;
  under: number;
  self: number;
  done: number;
  kick: number;
  plunge: number;
  deep: boolean;
  over: boolean;
};

export function freshLive(): Live {
  return {
    mode: "room",
    t: 0,
    s: 0,
    x: 0,
    sink: 0,
    endT: 0,
    placed: 0,
    gap: 0,
    sea: false,
    under: 0,
    self: 0,
    done: 0,
    kick: 0,
    plunge: 9,
    deep: false,
    over: false,
  };
}
