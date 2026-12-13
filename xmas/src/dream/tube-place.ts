import * as THREE from "three";
import { rangeTo } from "../core/range";
import { arcAt, lineAt, surface } from "./tube-size";

export type Lump = { s: number; th: number; turn: number; half: number; r: number };

const BODY = 0.32;
const a = new THREE.Vector3();
const b = new THREE.Vector3();

export function inward(s: number, th: number, out = new THREE.Vector3()): THREE.Vector3 {
  surface(s, th + 0.01, a).sub(surface(s, th - 0.01, b));
  const across = a.clone();
  surface(s + 0.02, th, a).sub(surface(s - 0.02, th, b));
  return out.crossVectors(across, a).normalize();
}

export function stand(s: number, th: number, turn: number): THREE.Matrix4 {
  const up = inward(s, th);
  const right = surface(s, th + 0.01, a)
    .clone()
    .sub(surface(s, th - 0.01, b))
    .normalize();
  const back = right.clone().cross(up).normalize();
  return new THREE.Matrix4()
    .makeBasis(right, up, back)
    .setPosition(surface(s, th))
    .multiply(new THREE.Matrix4().makeRotationY(turn));
}

export function lie({ s, th, turn, half, r }: Lump): THREE.Matrix4 {
  const far = arcAt(s, th);
  const on = (t: number, lift: number): THREE.Vector3 => {
    const at = s - Math.cos(turn) * t;
    const angle = th + (Math.sin(turn) * t) / far;
    return surface(at, angle).addScaledVector(inward(at, angle), lift);
  };
  const up = inward(s, th);
  const front = on(-half, r);
  const back = on(half, r);
  const sunk = rangeTo(-1, 1, 1 / 6).map((t) => {
    const axis = front.clone().lerp(back, (t + 1) / 2);
    const least = on(t * half, r);
    return least.sub(axis).dot(up);
  });
  const long = back.clone().sub(front).normalize();
  const right = up.clone().cross(long).normalize();
  const top = long.clone().cross(right);
  return new THREE.Matrix4()
    .makeBasis(right, top, long)
    .setPosition(front.lerp(back, 0.5).addScaledVector(up, Math.max(0, ...sunk)));
}

const turnOf = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

export function bump(lumps: readonly Lump[], s: number, x: number): [number, number] {
  const now = { s, th: lineAt(s) + x / arcAt(s), hit: false };
  for (const k of lumps) {
    if (Math.abs(now.s - k.s) > k.half + k.r + BODY) continue;
    const far = arcAt(k.s, k.th);
    const dx = Math.sin(k.turn);
    const ds = -Math.cos(k.turn);
    const ax = turnOf(now.th - k.th) * far;
    const as = now.s - k.s;
    const t = Math.max(-k.half, Math.min(k.half, ax * dx + as * ds));
    const ex = ax - dx * t;
    const es = as - ds * t;
    const d = Math.hypot(ex, es);
    const want = k.r + BODY;
    if (d >= want || d < 1e-4) continue;
    now.s += (es / d) * (want - d);
    now.th += ((ex / d) * (want - d)) / far;
    now.hit = true;
  }
  return now.hit ? [now.s, turnOf(now.th - lineAt(now.s)) * arcAt(now.s)] : [s, x];
}
