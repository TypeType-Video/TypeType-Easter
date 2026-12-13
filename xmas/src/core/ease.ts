export function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function mix(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

export function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

export function settle(t: number): number {
  return smooth(clamp01(t));
}

export function smoothstep(low: number, high: number, x: number): number {
  return settle((x - low) / (high - low));
}

export function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function bell(x: number, width: number): number {
  return Math.exp(-(x * x) / (width * width));
}
