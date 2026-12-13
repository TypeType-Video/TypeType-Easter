import { indices } from "../core/range";
import { C, type Paint } from "./paint";

export const BIG = 4;
const WIDE = 6;
const HIGH = 5;
const THROW = 0.85;
const PULL = 190;
const ZIG = [1, -2, 2, 0, -1] as const;
const SKIN = "#ff8fa3";
const SHADE = "#a11f3c";
const CLOUD = "#c9ced6";

type Bit = {
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly size: number;
  readonly color: string;
};

const spread = (far: number): number => (Math.random() - 0.5) * 2 * far;

function bit(x: number, y: number, size: number, color: string, force: number): Bit {
  return {
    x,
    y,
    vx: x * 6 * force + spread(34),
    vy: y * 3 * force - 46 + spread(44),
    size,
    color,
  };
}

function ink(i: number, j: number): string {
  if (i < WIDE / 2) return j === 0 ? SKIN : j === HIGH - 1 ? SHADE : C.r;
  return j === HIGH - 1 ? CLOUD : C.w;
}

const corner = (i: number, j: number): boolean =>
  (i === 0 || i === WIDE - 1) && (j === 0 || j === HIGH - 1);

export function shatter(): readonly Bit[] {
  const shell = [...indices(0, WIDE)].flatMap((i) =>
    [...indices(0, HIGH)]
      .filter((j) => !corner(i, j))
      .map((j) =>
        bit(
          (i - WIDE / 2 + 0.5) * BIG,
          (j - HIGH / 2 + 0.5) * BIG,
          2 + Math.round(Math.random() * 2),
          ink(i, j),
          1,
        ),
      ),
  );
  const powder = Array.from(indices(0, 90), (n) =>
    bit(spread(9), spread(7), 1, n % 3 ? "#ffe9b8" : C.y, 1.5),
  );
  return [...powder, ...shell];
}

export function drawBits(
  p: Paint,
  bits: readonly Bit[],
  at: { x: number; y: number },
  flown: number,
  shiver: number,
): void {
  const t = flown * THROW;
  for (const { x, y, vx, vy, size, color } of bits) {
    const whole = size > 1 ? BIG + (size - BIG) * Math.min(1, flown * 4) : 1;
    p.rect(
      at.x + x + vx * t + spread(shiver) - whole / 2,
      at.y + y + vy * t + (PULL * t * t) / 2 + spread(shiver) - whole / 2,
      whole,
      whole,
      color,
    );
  }
}

export function drawHalves(
  p: Paint,
  at: { x: number; y: number },
  scale: number,
  gap: number,
): void {
  const row = (scale * HIGH) / (HIGH * BIG);
  for (const j of indices(0, HIGH * BIG)) {
    const y = at.y + (j - (HIGH * BIG) / 2) * row;
    const round = scale > 1.5 && (j < BIG || j >= (HIGH - 1) * BIG) ? scale * 0.75 : 0;
    const half = (WIDE / 2) * scale - round;
    const crack = gap > 0 ? (ZIG[Math.floor(j / BIG)] ?? 0) * Math.min(1, gap) : 0;
    const line = Math.floor(j / BIG);
    p.rect(at.x - half - gap, y, half + crack, Math.ceil(row), ink(0, line));
    p.rect(at.x + crack + gap, y, half - crack, Math.ceil(row), ink(WIDE - 1, line));
  }
}
