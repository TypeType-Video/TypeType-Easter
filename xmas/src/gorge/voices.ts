import { range } from "../core/range";
import { DUEL, notesOf, singersOf } from "./duel-notes";
import { at } from "./time";

type Voice = {
  readonly from: number;
  readonly to: number;
  readonly who: 0 | 1 | 2;
  readonly level: number;
};

const SUNG: readonly (readonly (readonly [number, number])[])[] = [
  [
    [0, 6],
    [6, 2],
    [8, 8],
  ],
  [
    [0, 4],
    [6, 2],
    [8, 2],
    [10, 6],
  ],
  [
    [0, 6],
    [6, 2],
    [8, 4],
    [12, 4],
  ],
  [
    [0, 10],
    [12, 4],
  ],
];

function levelAt(bar: number): number {
  if (bar < 8) return 0.45;
  if (bar < 20) return 0.55;
  if (bar < 32) return 1;
  return bar < 64 ? 0.6 : 0.9;
}

const duel = DUEL.flatMap(([bar, text, who]) =>
  notesOf(text).flatMap(({ step, length }) =>
    singersOf(who).map(
      (one): Voice => ({ from: at(bar, step), to: at(bar, step + length), who: one, level: 1 }),
    ),
  ),
);
const sung = range(4, 67)
  .filter((bar) => bar < 32 || bar > 51)
  .flatMap((bar) =>
    (SUNG[bar % 4] ?? []).map(
      ([step, length]): Voice => ({
        from: at(bar, step),
        to: at(bar, step + length),
        who: 2,
        level: levelAt(bar),
      }),
    ),
  );
const calls = [
  ...[0, 3, 6, 8].map((step) => [43, step, step === 8 ? 16 : step + 2.4] as const),
  ...[0, 4, 8].map((step) => [67, step, step + (step === 8 ? 7 : 3)] as const),
].map(([bar, step, end]): Voice => ({ from: at(bar, step), to: at(bar, end), who: 2, level: 1.2 }));
const voices = [...duel, ...sung, ...calls].sort((a, b) => a.from - b.from);

export function sing(t: number, who: 0 | 1): number {
  const heard = { level: 0 };
  for (const voice of voices) {
    if (voice.from > t) break;
    if (voice.to + 0.4 < t || (voice.who !== 2 && voice.who !== who)) continue;
    const rise = Math.min(1, (t - voice.from) / 0.04);
    const fall = t > voice.to - 0.03 ? Math.exp(-(t - voice.to + 0.03) / 0.07) : 1;
    heard.level = Math.max(heard.level, voice.level * rise * fall);
  }
  return heard.level;
}
