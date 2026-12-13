import type { Dive } from "./body-dive";
import type { BodyRun } from "./body-run";
import { mix, settle } from "./core/ease";

const FORESEEN = 0.2;
const PLUNGES = 3;
const BESIDE = 0.08;
const CALM = 0.32;
const DAZZLED = 0.06;
const OPENED = 0.1;

export function liquidGap({ parts }: BodyRun, dive: Dive, room: number): number {
  const { chyme, swim, view, whirl } = parts;
  const { level } = dive.liquid;
  const { x, y, z } = view.eye.position;
  const slope = (chyme.levelAt(x + BESIDE, z) - level) / BESIDE;
  const across = (chyme.levelAt(x, z + BESIDE) - level) / BESIDE;
  const above = (y - level) / Math.hypot(1, slope, across);
  const falling = Math.max(0, -swim.speed.y);
  const landing = above > 0 ? Math.max(0, above - FORESEEN * falling) : -above;
  const wary = Math.max(settle(falling / PLUNGES), whirl.strength * dive.sunk);
  const skimming = mix(CALM + OPENED * whirl.strength, DAZZLED, wary) + 1.2 * landing;
  const below = Math.min(CALM + 0.5 * room, mix(1, skimming, whirl.strength));
  return mix(Math.min(room, skimming), below, dive.sunk);
}
