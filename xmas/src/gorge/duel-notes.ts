import { range } from "../core/range";

type Singer = "A" | "B" | "AB";

export const DUEL: readonly (readonly [number, string, Singer])[] = [
  [32, "r.r.t-r. f-..t-r.", "A"],
  [33, "r.r.t.f. R-----..", "A"],
  [34, "r.r.t-r. f-..t-r.", "B"],
  [35, "r.t.f.t. R---f-r-", "B"],
  [36, "rr.t.r.f f.t.r-..", "A"],
  [37, "rr.t.r.f f.R.f-..", "B"],
  [38, "R.f.t.r. rrttff.R", "A"],
  [39, "R.f.t.f. rrttffR-", "B"],
  [40, "r.t.f-r. ........", "A"],
  [40, "........ r.t.R-f.", "B"],
  [41, "rt.f.... rf.t....", "A"],
  [41, "....rt.f ....ffRR", "B"],
  [42, "r.r.t-r. f-f-R-R-", "AB"],
];

export type Note = { readonly step: number; readonly length: number };

export function notesOf(text: string): Note[] {
  const line = text.replace(/ /g, "");
  return range(0, 16)
    .filter((i) => /[rtfR]/.test(line[i] ?? "."))
    .map((step) => ({ step, length: 1 + (/^-*/.exec(line.slice(step + 1))?.[0].length ?? 0) }));
}

export function singersOf(who: Singer): readonly (0 | 1)[] {
  return who === "AB" ? [0, 1] : [who === "A" ? 0 : 1];
}

export function throwerOf(who: Singer, half: number): 0 | 1 {
  if (who === "AB") return half ? 1 : 0;
  return who === "A" ? 0 : 1;
}
