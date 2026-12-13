export const PIX = 0.085;
export const HEAD = { w: 120, h: 128, cy: 46 };
export const JAW = 24;
export const LONG = {
  climb: 59 * PIX,
  throw: 42 * PIX,
  neck: 59 * PIX,
  small: 20 * PIX,
  pin: 66 * 0.051,
};

export function mouthLine(gape: number): number {
  const drop = Math.round(gape * JAW);
  const line = HEAD.cy + 9;
  const top = line - 3 - gape * 3;
  const low = line + drop + 5 + gape * 4;
  return (top + low) / 2 - HEAD.h / 2;
}
