import * as THREE from "three";
import { batch, limb, link } from "./bug-kit";
import { shapes } from "./bug-shapes";
import { clamp } from "./core/ease";
import { indices } from "./core/range";
import { ratBodies } from "./rat-body";
import { type Rat, SPINE } from "./rat-kind";
import { createLegPlacer } from "./rat-leg";
import { sunkenStandard } from "./sky-light";
import { behind } from "./trail";

const TAIL = 16;
const WHISKERS = 5;

export type RatDraw = { begin(): void; draw(r: Rat, dt: number): void; end(): void };

function frame(
  out: THREE.Matrix4,
  origin: THREE.Vector3,
  forward: THREE.Vector3,
  normalUp: THREE.Vector3,
  up: THREE.Vector3,
  side: THREE.Vector3,
): THREE.Matrix4 {
  up.copy(normalUp).addScaledVector(forward, -normalUp.dot(forward)).normalize();
  side.crossVectors(up, forward).normalize();
  return out.makeBasis(side, up, forward).setPosition(origin);
}

export function createRatDraw(group: THREE.Group, count: number): RatDraw {
  const bodies = ratBodies(group, shapes.rat(), count);
  const limbShape = shapes.limb();
  const eyes = batch(group, shapes.eye(), sunkenStandard(0x050302, 0.08, 0.3), count * 2);
  const tails = batch(group, shapes.tail(), sunkenStandard(0x6a5450, 0.38), count * TAIL);
  const legs = batch(group, limbShape, sunkenStandard(0x342c26, 0.95), count * 8);
  const paws = batch(group, limbShape, sunkenStandard(0x7a5852, 0.42), count * 4);
  const whiskers = batch(group, limbShape, sunkenStandard(0x4a423a, 0.5), count * WHISKERS * 2);
  const all = [bodies, eyes, tails, legs, paws, whiskers] as const;
  const placeLeg = createLegPlacer(legs, paws);
  const pivot = new THREE.Vector3();
  const hips = new THREE.Vector3();
  const hipNormal = new THREE.Vector3();
  const backDir = new THREE.Vector3();
  const headDir = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3();
  const frontPose = new THREE.Matrix4();
  const rearPose = new THREE.Matrix4();
  const matrix = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const before = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const eyeAt = [1, -1].map((s) =>
    new THREE.Matrix4().compose(
      new THREE.Vector3(0.0165 * s, 0.029, 0.12),
      new THREE.Quaternion(),
      new THREE.Vector3().setScalar(0.0032),
    ),
  );

  function draw(r: Rat, dt: number): void {
    const gallop = clamp((r.speed - 0.55) / 0.5, 0, 1);
    const beat = Math.sin(r.cycle * Math.PI * 2);
    const lift = 0.007 + (r.speed > 0.05 ? Math.abs(beat) * (0.002 + 0.006 * gallop) : 0);
    pivot.copy(r.position).addScaledVector(r.normal, lift);
    behind(r.trail, r.position, SPINE * (1 + 0.14 * beat * gallop), hips, hipNormal);
    hips.addScaledVector(hipNormal, lift);
    backDir.subVectors(pivot, hips).normalize();
    side.crossVectors(r.normal, backDir).normalize();
    backDir.applyAxisAngle(side, -0.55 * r.rear);
    pivot.copy(hips).addScaledVector(backDir, SPINE);
    frame(rearPose, pivot, backDir, r.normal, up, side);
    headDir.copy(r.forward).applyAxisAngle(r.normal, r.yaw * (1 - r.rear * 0.5));
    side.crossVectors(r.normal, headDir).normalize();
    const sniff = r.mode === "pause" ? Math.sin(r.whisk * 38) * 0.04 : 0;
    headDir.applyAxisAngle(side, -1.05 * r.rear - sniff);
    frame(frontPose, pivot, headDir, r.normal, up, side);
    bodies.put(frontPose, rearPose);
    for (const eye of eyeAt) eyes.put(matrix.multiplyMatrices(frontPose, eye));
    const whisk =
      r.mode === "freeze" ? 0 : Math.sin(r.whisk * 52) * (r.mode === "pause" ? 0.35 : 0.12);
    for (const s of [1, -1])
      for (const k of indices(0, WHISKERS))
        whiskers.put(
          limb(
            frontPose,
            matrix,
            0.006,
            0.011 + k * 0.0014,
            0.148,
            s,
            0.55 + k * 0.12 + whisk,
            0.12 - k * 0.07,
            0.03 + k * 0.004,
            0.00035,
          ),
        );
    for (const leg of r.legs) placeLeg(r, leg, leg.front ? frontPose : rearPose, gallop, dt);
    before.set(0, 0.03, -0.083).applyMatrix4(rearPose);
    for (const k of indices(1, TAIL + 1)) {
      behind(r.trail, r.position, SPINE + 0.04 + k * 0.012, point, normal);
      point.addScaledVector(normal, 0.026 * Math.max(0, 1 - k / 5) + 0.003);
      tails.put(link(matrix, before, point, normal, 0.0052 * (1 - (k / TAIL) * 0.72), 1.04));
      before.copy(point);
    }
  }

  return {
    begin() {
      for (const b of all) b.begin();
    },
    draw,
    end() {
      for (const b of all) b.end();
    },
  };
}
