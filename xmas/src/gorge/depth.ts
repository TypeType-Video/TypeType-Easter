import { smoothstep } from "../core/ease";
import { range } from "../core/range";
import { at, BANG, BAR } from "./time";

const HEART = [
  [0, 3, 8, 11],
  [0, 3, 8, 11],
  [0, 3, 4, 7, 8, 11, 12, 15],
  [0, 3, 4, 7, 8, 11, 12, 15],
  [0, 4, 8, 12],
  [0, 4, 8, 12],
  [0, 2, 4, 6, 8, 10, 12, 14],
  [0, 2, 4, 6, 8, 10, 12, 14],
];
const LAMP = [
  [0, 96],
  [4, 66],
  [8, 38],
  [12, 29],
  [18, 26],
  [20, 30],
  [31, 28],
  [33, 22],
  [44, 19],
  [51, 17],
  [53.5, 29],
  [63, 26],
  [66.6, 11],
  [67.62, 0],
  [68, -14],
] as const;
const PACE = 20;
const HELD = 10.5;
const RATE = 120;

export const feet: readonly number[] = range(0, 68).flatMap((bar) =>
  (HEART[bar - 44] ?? [0, 4, 8, 12]).map((step) => at(bar, step)),
);

const FROM = at(44);
const TO = at(52);
const beats = [...feet.filter((foot) => foot >= FROM && foot < TO), TO];

export function drift(t: number): number {
  if (t <= FROM || t >= TO) return t;
  const next = beats.findIndex((beat) => beat > t);
  const a = beats[next - 1] ?? FROM;
  const b = beats[next] ?? TO;
  const leap = Math.min(0.2, b - a);
  const k = Math.max(0, (t - (b - leap)) / leap);
  return a + (b - a) * (0.08 * ((t - a) / (b - a)) + 0.92 * k * k);
}

export function mouth(t: number): number {
  const bar = t / BAR;
  const next = LAMP.findIndex((key, i) => i > 0 && bar <= key[0]);
  const p = LAMP[next - 1];
  const q = LAMP[next];
  if (!p || !q) return -14;
  const k = Math.max(0, (bar - p[0]) / (q[0] - p[0]));
  return p[1] + (q[1] - p[1]) * (q[1] === 0 ? k * k * 0.6 + k * 0.4 : k);
}

const slow: number[] = [0];
for (const i of range(1, BANG * RATE + 3)) {
  const bar = i / RATE / BAR;
  const held = smoothstep(51.4, 52.2, bar) * (1 - smoothstep(63.4, 64.2, bar));
  slow.push((slow[i - 1] ?? 0) + ((PACE - HELD) * held) / RATE);
}

export function fallen(t: number): number {
  const u = Math.max(0, Math.min(t, BANG)) * RATE;
  const i = Math.floor(u);
  const k = u - i;
  const lost = (slow[i] ?? 0) * (1 - k) + (slow[i + 1] ?? 0) * k;
  return PACE * drift(Math.min(t, BANG)) - lost + (t > BANG ? 165 * (t - BANG) : 0);
}
