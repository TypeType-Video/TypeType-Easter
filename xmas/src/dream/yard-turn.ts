import * as THREE from "three";
import { ramp } from "./glsl";
import { LOWER } from "./pool-size";
import { PIVOT, ZC } from "./yard-size";

const OVER = 2.3;
const BACK = 1.5;
const SPEED = 1.7;
const SINK = 0.9;
const ALONG = new THREE.Vector3(1, 0, 0);

export function createTurn(doorX: number) {
  const here = new THREE.Vector3();
  const live = { way: 0, t: 0, angle: 0 };
  const edge = doorX - 0.64;
  return {
    here,
    live,
    edge,
    enter(x: number, z: number): void {
      here.set(x, LOWER.y, z);
      Object.assign(live, { way: 0, t: 0, angle: 0 });
    },
    due(): number {
      if (live.way) return 0;
      if (live.angle === 0) return here.x < edge ? 1 : 0;
      return here.x > doorX + 0.35 ? -1 : 0;
    },
    start(way: number): void {
      live.way = way;
      live.t = 0;
    },
    carry(dt: number, wish: number): boolean {
      const over = live.way > 0;
      live.t = Math.min(1, live.t + dt / (over ? OVER : BACK));
      const { t } = live;
      const turned = over ? ramp(0.16, 0.9, t) : 1 - ramp(0.05, 0.92, t);
      live.angle = Math.PI * turned;
      const own = ramp(0.75, 1, t);
      here.x += wish * own - live.way * SPEED * dt * (1 - own);
      if (t < 1) return false;
      live.way = 0;
      return true;
    },
    rush: (): number => (live.way ? Math.sin(Math.PI * live.t) : 0),
    place(p: THREE.Vector3, basis: THREE.Quaternion): void {
      const { way, t, angle } = live;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const y = LOWER.y - PIVOT;
      const z = here.z - ZC;
      const sunk = way > 0 ? SINK * ramp(0, 0.42, t) * (1 - ramp(0.42, 0.97, t)) : 0;
      p.set(here.x, PIVOT + y * c - z * s - sunk, ZC + y * s + z * c);
      basis.setFromAxisAngle(ALONG, angle);
    },
  };
}
