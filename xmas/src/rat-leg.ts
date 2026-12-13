import * as THREE from "three";
import { type Batch, link } from "./bug-kit";
import { clamp, smooth } from "./core/ease";
import { HIPS, type Leg, type Rat } from "./rat-kind";

export type PlaceLeg = (r: Rat, leg: Leg, base: THREE.Matrix4, gallop: number, dt: number) => void;

export function createLegPlacer(legs: Batch, paws: Batch): PlaceLeg {
  const at = new THREE.Vector3();
  const knee = new THREE.Vector3();
  const reach = new THREE.Vector3();
  const bend = new THREE.Vector3();
  const neutral = new THREE.Vector3();
  const point = new THREE.Vector3();
  const before = new THREE.Vector3();
  const toward = new THREE.Vector3();
  const matrix = new THREE.Matrix4();

  function ground(r: Rat, from: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
    return out
      .copy(from)
      .addScaledVector(r.normal, -toward.subVectors(from, r.position).dot(r.normal) + 0.002);
  }

  return (r, leg, base, gallop, dt) => {
    const hip = leg.front ? HIPS.front : HIPS.hind;
    at.set(hip.x * leg.side, hip.y, hip.z).applyMatrix4(base);
    ground(r, at, neutral).addScaledVector(r.right, leg.side * 0.006);
    const duty = 0.62 - 0.22 * gallop;
    const stride = 0.07 + 0.05 * r.speed;
    const target = reach.copy(neutral).addScaledVector(r.forward, (stride * duty) / 2);
    if (leg.step === -2) {
      leg.planted.copy(neutral);
      leg.step = -1;
    }
    if (r.speed > 0.05) {
      const phase = (((r.cycle + leg.trot + (leg.bound - leg.trot) * gallop) % 1) + 1) % 1;
      const swing = phase >= duty;
      if (swing && !leg.swinging) leg.from.copy(leg.planted);
      if (swing) {
        const s = smooth((phase - duty) / (1 - duty));
        leg.planted
          .lerpVectors(leg.from, target, s)
          .addScaledVector(r.normal, Math.sin(Math.PI * s) * (0.01 + 0.008 * gallop));
      } else if (leg.swinging) leg.planted.copy(target);
      leg.swinging = swing;
      leg.step = -1;
    } else if (leg.step >= 0) {
      leg.step = Math.min(1, leg.step + dt / 0.11);
      leg.planted
        .lerpVectors(leg.from, neutral, smooth(leg.step))
        .addScaledVector(r.normal, Math.sin(Math.PI * leg.step) * 0.008);
      if (leg.step >= 1) leg.step = -1;
    } else if (leg.planted.distanceTo(neutral) > 0.022) {
      leg.from.copy(leg.planted);
      leg.step = 0;
      leg.swinging = false;
    }
    const foot = leg.planted;
    toward.subVectors(foot, at);
    const d = clamp(toward.length(), 0.01, hip.upper + hip.lower - 0.002);
    toward.normalize();
    const a = (hip.upper * hip.upper - hip.lower * hip.lower + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, hip.upper * hip.upper - a * a));
    bend
      .copy(r.forward)
      .multiplyScalar(leg.front ? -1 : 1)
      .addScaledVector(r.right, leg.side * 0.4);
    bend.addScaledVector(toward, -bend.dot(toward)).normalize();
    knee.copy(at).addScaledVector(toward, a).addScaledVector(bend, h);
    const wrist = point.copy(at).addScaledVector(toward, d);
    legs.put(link(matrix, knee, at, r.normal, hip.thigh));
    legs.put(link(matrix, wrist, knee, r.normal, hip.shin));
    before.copy(wrist).addScaledVector(r.forward, hip.paw).addScaledVector(r.normal, -0.002);
    paws.put(link(matrix, before, wrist, r.normal, leg.front ? 0.0032 : 0.0038, 1));
  };
}
