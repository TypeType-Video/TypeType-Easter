import type { Dab, Kind, Stroke } from "./plan";

export type Step = {
  readonly from: Dab;
  readonly to: Dab;
  readonly stroke: Stroke;
  readonly drawn: boolean;
  readonly end: number;
};

const SHARE: Readonly<Record<Kind, number>> = { lead: 0.2, name: 0.36, pastel: 0.34, lamp: 0.1 };
const FLYING = 0.45;

type Leg = Omit<Step, "end"> & { readonly cost: number };

function apart({ at: [a, b] }: Dab, { at: [c, d] }: Dab): number {
  return Math.hypot(c - a, d - b);
}

function legsOf(strokes: readonly Stroke[], start: Dab): Leg[] {
  const hand = { at: start };
  return strokes.flatMap((stroke) =>
    stroke.dabs.map((to, n) => {
      const from = hand.at;
      hand.at = to;
      const cost = apart(from, to) * (n === 0 ? FLYING : 1) + 0.001;
      return { from, to, stroke, drawn: n > 0, cost };
    }),
  );
}

export function routeOf(strokes: readonly Stroke[], start: Dab): Step[] {
  const legs = legsOf(strokes, start);
  const totals = new Map<Kind, number>();
  for (const { stroke, cost } of legs)
    totals.set(stroke.kind, (totals.get(stroke.kind) ?? 0) + cost);
  const sum = { at: 0 };
  return legs.map(({ cost, ...leg }) => {
    const { kind } = leg.stroke;
    sum.at += (cost / (totals.get(kind) ?? 1)) * SHARE[kind];
    return { ...leg, end: sum.at };
  });
}
