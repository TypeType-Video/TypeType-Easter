import { bell, mix, smoothstep } from "../core/ease";
import { CONTRACT, GRIP, GRIPPED, OUTLET, RADIUS, REST, SPHINCTER } from "./esophagus-shader";

type Live = Readonly<
  Record<"uPlayer" | "uWave" | "uEnd" | "uHeld" | "uGrip", { readonly value: number }>
>;

export function openingOf(live: Live): (z: number) => number {
  return (z) => {
    const d = z - live.uPlayer.value;
    const bolus = smoothstep(-0.95, -0.3, d) * (1 - smoothstep(1.95, 2.45, d));
    const w = z - live.uWave.value;
    const squeeze =
      Math.max(bell(w - 0.45, 0.35), 0.9 * bell(w - 1.25, 0.42), 0.8 * bell(w - 2.1, 0.5)) *
      (w + 0.6 >= 0 ? 1 : 0);
    const relax = 0.12 * bell(w + 0.8, 0.45);
    const end = live.uEnd.value;
    const outlet = smoothstep(end - 0.1, end - 0.5, z);
    const sphincter =
      smoothstep(end + 0.7, end + 0.25, z) *
      (1 - outlet) *
      (1 - bell(live.uWave.value - (end + 0.4), 1.6)) *
      (1 - live.uHeld.value);
    const k =
      (REST + (1 - REST) * bolus) *
      (1 + relax) *
      (1 - CONTRACT * squeeze) *
      (1 - GRIP * live.uGrip.value * bell(d, GRIPPED));
    return mix(Math.min(k, mix(k, SPHINCTER, sphincter)), OUTLET / RADIUS, outlet);
  };
}
