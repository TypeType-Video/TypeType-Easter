import { SCALE, W } from "../finale/flat";
import { t } from "../i18n";
import { at } from "./score";
import { strikeOf } from "./strike";
import type { World } from "./world";

type Line = {
  readonly id: string;
  readonly from: number;
  readonly long: number;
  readonly words: readonly [string, string];
};

export const SPEED = 18 * t.pace;
const HELLO: Line = { id: "hello", from: at(0), long: 2, words: t.hello };
const FAREWELL: Line = {
  id: "bye",
  from: at(41, 7),
  long: at(43, 8) - at(41, 7),
  words: t.farewell,
};

function lineOf(w: World): Line | null {
  const strike = strikeOf(w);
  const landed = [...w.hits]
    .map((hit, n) => ({ hit, n }))
    .find(
      ({ hit, n }) => hit && (n === 0 || hit.landed) && w.t - hit.at < 2.6 && w.t > hit.at + 0.5,
    );
  if (landed?.hit?.landed)
    return {
      id: "touched",
      from: landed.hit.at + 1.1,
      long: 2.2,
      words: t.touched,
    };
  if (landed?.hit && strike)
    return { id: "missed", from: landed.hit.at + 0.5, long: 1.8, words: t.missed };
  return [HELLO, FAREWELL].find(({ from, long }) => w.t >= from && w.t < from + long) ?? null;
}

type Said = {
  readonly id: string;
  readonly words: readonly [string, string];
  readonly shown: number;
};

export function bubble(w: World, hi: CanvasRenderingContext2D, { id, words, shown }: Said): void {
  const [a, b] = words;
  const S = SCALE;
  hi.font = `${t.size(9) * S}px "Pixelify Sans", monospace`;
  const wide = Math.ceil(Math.max(hi.measureText(a).width, hi.measureText(b).width) / S) + 14;
  const high = b ? 31 : 19;
  const x = Math.min(250, W - wide - 6);
  const y = 14;
  hi.fillStyle = "#000";
  hi.fillRect((x - 2) * S, (y - 2) * S, (wide + 4) * S, (high + 4) * S);
  hi.fillStyle = "#fff";
  hi.fillRect(x * S, y * S, wide * S, high * S);
  for (const n of [0, 1, 2, 3, 4, 5])
    hi.fillRect((x - 6 + n) * S, (y + 13 - n * 0.5) * S, S, (1 + n) * S);
  hi.fillStyle = "#000";
  hi.fillText(a.slice(0, shown), (x + 7) * S, (y + 13) * S);
  hi.fillText(b.slice(0, Math.max(0, shown - a.length)), (x + 7) * S, (y + 25) * S);
  const key = `${id}${shown}`;
  const letter = `${a}${b}`.charAt(shown - 1);
  if (shown < 1 || w.heard.has(key) || !/\p{L}/u.test(letter)) return;
  w.heard.add(key);
  const voice = (["voix-1", "voix-2", "voix-3"] as const)[(letter.charCodeAt(0) * 7 + shown) % 3];
  w.noises.play(voice ?? "voix-1", 0.75, 0.15);
}

export function speak(w: World, hi: CanvasRenderingContext2D): void {
  const line = lineOf(w);
  if (!line || w.t < line.from || w.heard.has(`told ${line.id}`)) return;
  const shown = Math.floor((w.t - line.from) * SPEED);
  bubble(w, hi, { id: line.id, words: line.words, shown });
}

export function showDamage(w: World, hi: CanvasRenderingContext2D): void {
  const strike = strikeOf(w);
  if (!strike?.hit?.landed || strike.since < 0 || strike.since > 1.3) return;
  const { hit, since } = strike;
  const S = SCALE;
  const rise = 12 * Math.exp(-since * 5) * Math.cos(since * 14);
  hi.font = `${16 * S}px "Pixelify Sans", monospace`;
  hi.textAlign = "center";
  const text = String(60 + Math.round(39 * hit.aim));
  const y = 114 - rise;
  hi.fillStyle = "#000";
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const)
    hi.fillText(text, (192 + dx) * S, (y + dy) * S);
  hi.fillStyle = "#e23b5a";
  hi.fillText(text, 192 * S, y * S);
  hi.textAlign = "left";
}
