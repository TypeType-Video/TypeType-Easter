import * as THREE from "three";
import type { BodyRun } from "./body-run";

const CLEAR = 0.24;
const LEAST = 0.4;
const PALE = 0.6;
const REJOINS = 3.5;
const POPS = 0.03;

type Tube = {
  centerX(z: number): number;
  centerY(z: number): number;
  radius(z: number): number;
};

function tubeAround({ parts, live }: BodyRun, z: number): Tube | null {
  const { vein, heart, artery } = parts;
  if (live.zone === "heart") return z > heart.start ? vein : heart;
  return live.zone === "cortex" && z > artery.end + 1 ? artery : null;
}

function tubeInSight(run: BodyRun, z: number): Tube | null {
  const { capillary, sinusoid } = run.parts;
  if (run.live.zone !== "liver") return tubeAround(run, z);
  if (z > sinusoid.start) return capillary;
  return {
    centerX: sinusoid.centerX,
    centerY: sinusoid.centerY,
    radius: (at) => (sinusoid.ceilingY(at) - sinusoid.floorY(at)) / 2,
  };
}

const ahead = new THREE.Vector3();

export function wallInSight(run: BodyRun, camera: THREE.Camera): number {
  const { x, y, z } = camera.position;
  const tube = tubeInSight(run, z);
  if (!tube) return Number.POSITIVE_INFINITY;
  camera.getWorldDirection(ahead);
  const dim = run.live.zone === "liver" ? PALE : 1;
  const room = dim * (tube.radius(z) - Math.hypot(x - tube.centerX(z), y - tube.centerY(z)));
  return Math.max((dim * CLEAR) / 2, room) / Math.max(0.01, Math.hypot(ahead.x, ahead.y));
}

export function createEyeKeeper(
  run: BodyRun,
): (eye: THREE.Vector3, meant: THREE.Vector3, dt: number) => void {
  const lag = new THREE.Vector3();
  const before = new THREE.Vector3();
  const rejoining = new THREE.Vector3();
  const { live, parts } = run;
  return (eye, meant, dt) => {
    const body = parts.organ.human.root.position;
    const { zone } = live;
    lag.subVectors(eye, meant);
    if (zone === "esophagus" || zone === "stomach") {
      body.subVectors(meant, eye).multiplyScalar(parts.gulp.grasp);
    } else if (zone === "intestine") {
      body.copy(rejoining).multiplyScalar(Math.exp(-REJOINS * dt));
      if (before.distanceTo(lag) > POPS) body.add(before).sub(lag);
    } else body.set(0, 0, 0);
    rejoining.copy(body);
    before.copy(lag);
    eye.add(body);
    if (zone !== "intestine") keepInTube(run, eye, body);
  };
}

function keepInTube(run: BodyRun, eye: THREE.Vector3, body: THREE.Vector3): void {
  const tube = tubeAround(run, eye.z);
  if (!tube) return;
  const radius = tube.radius(eye.z);
  const x = tube.centerX(eye.z);
  const y = tube.centerY(eye.z);
  const out = Math.hypot(eye.x - x, eye.y - y);
  const most = Math.max(radius * LEAST, radius - CLEAR);
  if (out <= most) return;
  body.set((eye.x - x) * (most / out - 1), (eye.y - y) * (most / out - 1), 0);
  eye.add(body);
}
