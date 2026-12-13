import { mix, settle } from "../core/ease";
import { indices } from "../core/range";
import { PILL_AT } from "../drag/drag-heart";
import { CUES, HALF_BAR } from "../drag/drag-time";
import { H, W } from "../finale/flat";
import { chance } from "../finale/slab-shape";
import { FIRST as BOX } from "./box";
import { C, drawPill, LX, type Paint } from "./paint";
import type { World } from "./world";

const HIT = 16 * HALF_BAR;
const WALLS = [16.45 * HALF_BAR, 16.8 * HALF_BAR] as const;
const LID = [16.8 * HALF_BAR, 17 * HALF_BAR] as const;
const FLOOR = BOX.y + BOX.h;
const MET = 112;
const START = PILL_AT.y * H;
const WIND = 260;
const STREAKS = 9;
const HOPS = [
  { from: 0, long: 0.46, high: 34 },
  { from: 0.46, long: 0.28, high: 11 },
  { from: 0.74, long: 0.16, high: 3 },
] as const;

export const CLAC = 17.75 * HALF_BAR;
export const CLOSED = LID[1];

function part(t: number, [from, to]: readonly [number, number]): number {
  const k = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return k * k;
}

function wind(p: Paint, t: number): void {
  const age = t - CUES.over;
  const slow = HIT - CUES.over;
  const gone = age < slow ? age : slow + (1 - Math.exp(-(age - slow) * 6)) / 6;
  const dim = 1 - settle((t - HIT) / 0.5);
  if (dim <= 0) return;
  p.g.globalAlpha = dim;
  for (const k of indices(0, STREAKS)) {
    const y = (chance(k, 71) * (H + 40) - gone * WIND + 4 * (H + 40)) % (H + 40);
    p.rect(chance(k, 72) * W, y - 20, 1, 9, "#737373");
  }
  p.g.globalAlpha = 1;
}

function sag(age: number, x: number): number {
  if (age < 0) return 0;
  const reach = Math.max(0, 1 - Math.abs(x - LX) / 150);
  return 13 * Math.exp(-age * 6) * Math.cos(age * 24) * reach ** 1.4;
}

function fold(p: Paint, t: number, floor: number): void {
  const wall = (part(t, WALLS) * Math.PI) / 2;
  const lid = wall + (part(t, LID) * Math.PI) / 2;
  for (const side of [-1, 1]) {
    const foot = LX + side * (BOX.w / 2 + 1);
    const top = [foot + side * Math.cos(wall) * BOX.h, floor - Math.sin(wall) * BOX.h] as const;
    const tip = [
      top[0] + side * Math.cos(lid) * (BOX.w / 2 + 1),
      top[1] - Math.sin(lid) * (BOX.w / 2 + 1),
    ] as const;
    p.line(foot, floor, top[0], top[1], "#ffffff", 2);
    p.line(top[0], top[1], tip[0], tip[1], "#ffffff", 2);
  }
}

function hop(age: number): number {
  const now = HOPS.find(({ from, long }) => age >= from && age < from + long);
  if (!now) return 0;
  const k = (age - now.from) / now.long;
  return 4 * now.high * k * (1 - k);
}

export function arrive({ p, pill, flat }: World, t: number): void {
  const age = t - HIT;
  const down = settle(age / 0.55);
  const near = Math.min(1, Math.max(0, (t - CUES.over) / (HIT - CUES.over)));
  const floor = age < 0 ? mix(H + 70, MET, near) : mix(MET, FLOOR, down);
  p.rect(0, 0, W, H, C.k);
  wind(p, t);
  if (t < CLOSED) {
    const bent = (x: number): number => floor + sag(age, x);
    for (const x of indices(LX - BOX.w / 2 - 1, LX + BOX.w / 2 + 1))
      p.rect(x, bent(x), 1, 2, "#ffffff");
    if (t < WALLS[0])
      for (const x of indices(0, BOX.h + BOX.w / 2))
        for (const side of [-1, 1]) {
          const spot = LX + side * (BOX.w / 2 + 1 + x);
          p.rect(spot, bent(spot), 1, 2, "#ffffff");
        }
    else fold(p, t, floor);
    pill.x = LX;
    pill.y = age < 0 ? mix(START, MET - 3, near ** 2) : floor - 4 + sag(age, LX) - hop(age);
  } else {
    const hard = Math.exp(-(t - CLOSED) * 14);
    const grow = Math.round(2 * hard);
    p.rect(BOX.x - 2 - grow, BOX.y - 2 - grow, BOX.w + 4 + 2 * grow, BOX.h + 4 + 2 * grow, "#fff");
    p.rect(BOX.x, BOX.y, BOX.w, BOX.h, C.k);
  }
  drawPill(p, pill.x, pill.y);
  flat.blit(0, 0);
  flat.show();
}
