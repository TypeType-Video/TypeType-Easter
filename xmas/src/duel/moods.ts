import { whereFrom } from "./dark";
import type { Face } from "./face";
import type { Hand } from "./hands";
import { at, claps, STEP } from "./score";
import type { Strike } from "./strike";
import type { World } from "./world";

type Mood = { face: Partial<Face>; left: Partial<Hand>; right: Partial<Hand>; away?: number };

const UP = -Math.PI / 2;
const REST = { left: { turn: Math.PI / 2 }, right: { turn: Math.PI / 2 } };
const SHRUG = {
  left: { x: 112, y: 66, open: 1, turn: UP - 0.5 },
  right: { x: 272, y: 66, open: 1, turn: UP + 0.5 },
};

function snapping(t: number): Partial<Hand> {
  const age = claps(t);
  return { x: 264, y: 74 + 3 * Math.exp(-age * 12), open: age < 0.12 ? 0.9 : 0.05, turn: UP + 0.2 };
}

function dodge({ turn, since }: Strike): Mood {
  const gone = since > -0.2 && since < 0.95 ? 1 : 0;
  if (turn === 0)
    return {
      away: -78 * gone,
      face: { lid: 0.42, low: 0.12, wide: 17, lookX: 0.6, lookY: 0.2, tilt: -0.5 },
      ...SHRUG,
    };
  if (turn === 1)
    return {
      away: 74 * gone,
      face: {
        lid: 0.86,
        low: 0.1,
        wide: 7,
        curve: -0.4,
        open: since < 1.2 ? 12 : 3,
        teeth: 0,
        tilt: 0.4,
      },
      left: REST.left,
      right: { x: 222 + 74 * gone, y: 78, open: 0.2, turn: Math.PI + 0.6 },
    };
  return {
    away: -74 * gone,
    face: {
      lid: 0.1,
      wide: 4,
      open: 3,
      teeth: 0,
      curve: 0,
      lookX: -1,
      lookY: -1,
      tilt: 0.5,
      puff: 1,
    },
    left: { x: 122, y: 88, open: 0.1, turn: Math.PI / 2 },
    right: snapping(since),
  };
}

function struck(since: number): Mood {
  if (since < 0.75)
    return {
      face: {
        lid: 0,
        pupil: 1,
        slant: -6,
        wide: 13,
        curve: -1.1,
        open: 9,
        tilt: 0.7,
        lookX: 0,
        lookY: 0,
      },
      left: { x: 96, y: 40, open: 1, turn: UP },
      right: { x: 288, y: 40, open: 1, turn: UP },
    };
  return {
    face: {
      lid: 0.25,
      low: 0.15,
      pupil: 1.4,
      wide: 21,
      curve: 1.3,
      open: 7,
      lookX: 0.9,
      lookY: -0.2,
      tilt: 0.2,
      puff: 1,
    },
    ...SHRUG,
  };
}

function waiting(strike: Strike): Mood {
  return {
    face: {
      lid: 0.45,
      wide: 13,
      lookX: Math.min(1, Math.max(-1, strike.age * 0.7 - 1.7)),
      lookY: 1,
    },
    left: { x: 126, y: 90, open: 0.1, turn: Math.PI / 2 },
    right: snapping(strike.age),
  };
}

export function moodOf(w: World, strike: Strike | null): Mood {
  const { t, act } = w;
  if (strike) {
    if (!strike.hit || strike.since < -0.2) return waiting(strike);
    return strike.hit.landed ? struck(strike.since) : dodge(strike);
  }
  const follow = { lookX: (w.pill.x - 192) / 70, lookY: 0.9 };
  const beat = Math.floor(t / (2 * STEP)) % 2;
  if (act.name === "surprise")
    return {
      face: { ...follow, lid: 0.04, slant: 4, glow: 1, wide: 20, open: 7, pupil: 2.4 },
      left: { x: 40, y: -20 },
      right: { x: 344, y: -20 },
    };
  if (act.name === "rain")
    return { face: { ...follow, lid: 0.34, wide: 16 }, left: REST.left, right: snapping(t) };
  if (act.name === "heavy") {
    const press = [at(12), at(13, 8), at(14)].some((when) => t > when - 0.1 && t < when + 0.5);
    const up = t > at(13, 7) && t < at(13, 15);
    return {
      face: { ...follow, lid: 0.28, glow: 1, slant: 2, wide: 18, curve: 1.2 },
      left: { x: 124, y: press ? (up ? 40 : 98) : 78, open: 1, turn: up ? UP : Math.PI / 2 },
      right: { x: 260, y: press ? (up ? 40 : 98) : 78, open: 1, turn: up ? UP : Math.PI / 2 },
    };
  }
  if (act.name === "beams")
    return {
      face: { ...follow, lid: 0.12, slant: 3, glow: 1, pupil: 2.4, wide: 17 },
      left: { x: 118, y: 62, open: beat, turn: 0.4 },
      right: { x: 266, y: 62, open: 1 - beat, turn: Math.PI - 0.4 },
    };
  if (act.name === "dark")
    return {
      face: { lid: 0.1, slant: 2, pupil: 2.6, lookX: whereFrom(t), lookY: 0.6, wide: 21, open: 6 },
      left: REST.left,
      right: REST.right,
    };
  if (act.name === "all")
    return {
      face: { ...follow, lid: 0.1, slant: 6, glow: 1, pupil: 2, wide: 19, curve: 0.7, open: 9 },
      left: { x: 116 + 8 * beat, y: 60, open: 1, turn: 0.6 },
      right: { x: 268 - 8 * beat, y: 60, open: 1, turn: Math.PI - 0.6 },
    };
  if (t < at(41, 2))
    return {
      face: {
        lid: 0.2,
        slant: 7,
        pupil: 1.2,
        wide: 15,
        curve: -0.7,
        open: 9,
        lookX: 0,
        lookY: 0.6,
      },
      left: { x: 120, y: 50, open: 1, turn: 0.8 },
      right: { x: 264, y: 50, open: 1, turn: Math.PI - 0.8 },
    };
  if (t < at(42))
    return {
      face: { lid: 0.4, low: 0.1, wide: 17, curve: 1.2, lookX: 0.5, lookY: 0, tilt: -0.3 },
      left: REST.left,
      right: snapping(t),
    };
  return { face: { lid: 0.5, low: 0.2, wide: 20, curve: 1.3, lookX: 0.2, lookY: 0.2 }, ...SHRUG };
}
