import * as THREE from "three";
import { mix, settle } from "../core/ease";
import { CUES, depthAt, HALF_BAR, lastSlab, SLABS } from "./drag-time";

const HIGH = 1.2;
const NEAR = 4.5;
const ROOMY = 5.5;
const TILT = 0.15;
const LEAVE = 26;

export type DragEye = {
  catch(camera: THREE.PerspectiveCamera): void;
  update(dt: number, t: number, home: number, rows: number, shift: THREE.Vector2): void;
};

function quake(t: number): number {
  const hits = [...CUES.bursts, CUES.slam, ...SLABS, CUES.snap];
  const force = [0.07, 0.07, 0.1, 0.15, 0.12, 0.12, 0.13, 0.14, 0.03];
  const before = t < CUES.bursts[0] ? 0.012 * settle(t / CUES.bursts[0]) : 0;
  return hits.reduce((sum, at, k) => {
    const age = t - at;
    return age < 0 ? sum : sum + (force[k] ?? 0) * Math.exp(-age * 7);
  }, before);
}

export function createDragEye(camera: THREE.PerspectiveCamera): DragEye {
  const from = new THREE.Vector3();
  const live = { y: HIGH, dist: NEAR };
  return {
    catch(now) {
      from.copy(now.position);
      live.y = from.y;
      live.dist = from.z;
    },
    update(dt, t, home, rows, shift) {
      const into = settle(t / (2 * HALF_BAR));
      const first = SLABS[0] ?? 0;
      const falling = settle((t - first) / 0.5);
      const ahead = 0.35 * falling;
      const follow = 1 - Math.exp(-dt * mix(6, 11, falling));
      live.y += (HIGH - depthAt(t) + ahead - live.y) * follow;
      const burst = t > first ? 0.5 * Math.exp(-lastSlab(t) * 2.2) : 0;
      const want = mix(mix(from.z, NEAR, into), ROOMY, falling) - burst;
      live.dist += (want - live.dist) * (1 - Math.exp(-dt * 8));
      const away = Math.max(0, t - CUES.hurl);
      const force = quake(t);
      const x = mix(from.x, home, into) + force * Math.sin(t * 71);
      const y = live.y - 0.5 * LEAVE * away * away * 4 + force * Math.cos(t * 63);
      const tall = 2 * live.dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const pixel = tall / Math.max(1, rows);
      const snapped = { x: Math.round(x / pixel) * pixel, y: Math.round(y / pixel) * pixel };
      shift.set((x - snapped.x) / pixel, (y - snapped.y) / pixel);
      camera.position.set(snapped.x, snapped.y, live.dist);
      camera.lookAt(snapped.x, snapped.y - TILT, 0);
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
    },
  };
}
