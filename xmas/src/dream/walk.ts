import type { Dream } from "./dream";
import { ramp } from "./glsl";
import { hop } from "./hop";
import type { Mode } from "./mode";
import { STRIDES } from "./stride";
import { DARK } from "./tv-time";

const TREAD: Readonly<Partial<Record<Mode, readonly [number, number]>>> = {
  tube: [0.24, 0.82],
  field: [0.1, 0.7],
  feast: [0.13, 0.76],
};

function paceOf({ live, player }: Dream): number {
  const z = player.pos.z;
  if (live.mode === "nursery") return 0.62 + 0.38 * ramp(5, 26, -z);
  if (live.mode === "tube") return 1 - player.low;
  if (live.mode === "feast") return 1 + 0.3 * ramp(12, -8, z) * (1 - ramp(-95, -116, z));
  return 1;
}

function tread(
  { live, player, pool, water, audio, tube, feast }: Dream,
  foot: -1 | 1,
  hard = 1,
): void {
  const p = player.pos;
  const inPool = live.mode === "pool";
  const depth = inPool ? pool.state.W - p.y : 0;
  if (depth > 0.06 && depth < 1.5) {
    audio.wade(0.5 + Math.min(1, depth));
    water.poke(p.x + foot * 0.12, p.z - 0.2, 0.2, -0.1);
  }
  if (live.mode === "feast" && feast.wet(p)) audio.wade(0.7);
  const [loud, pitch] = TREAD[live.mode] ?? [0.24, 1];
  const soaked = pool.state.W > p.y + 0.2 ? 0.05 : 0.2;
  audio.step((inPool ? soaked : loud) * hard, foot, pitch);
  if (live.mode === "tube") tube.stamp(live.s + 0.1, live.x, foot);
}

export function walkDream(d: Dream, dt: number): void {
  const { live, player } = d;
  if (live.done > DARK) return;
  const want = player.want(dt);
  const sy = Math.sin(player.yaw);
  const cy = Math.cos(player.yaw);
  const dx = sy * want.f + cy * want.s;
  const dz = -cy * want.f + sy * want.s;
  player.speed = paceOf(d);
  const from = live.mode;
  const walked = STRIDES[from](d, { dx, dz, dt });
  if (from === "tube" && live.mode === "feast") return;
  const landed = hop(d, dt);
  if (landed) {
    tread(d, -1, 1 + 0.5 * landed);
    tread(d, 1, 1 + 0.3 * landed);
  }
  if (player.high) return;
  const foot = player.walked(walked, dt);
  if (foot) tread(d, foot);
}
