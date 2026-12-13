import { CH, ROOT } from "./m1-notes";
import type { Step } from "./m1-score";

export function home(
  over: boolean,
  k: number,
  pos: number,
  tune: number,
  ci: number,
): Partial<Step> {
  return {
    pause: true,
    hush: over,
    chord: CH[ci] ?? [],
    root: ROOT[ci] ?? 46,
    bell: !over && k < 5 && tune > 0 ? { note: tune, level: 0.1 } : null,
    didge: over ? 0 : pos === 0 ? 0.45 * (1 - k / 6) : null,
  };
}
