import * as THREE from "three";
import { FAR, type Guest } from "./feast-folk-seats";
import { ARM } from "./feast-folk-snow";
import type { V } from "./feast-size";
import { pick } from "./pick";
import { V as vec } from "./vec";

export type Pose = {
  readonly lean: number;
  readonly sway: number;
  readonly nod: number;
  readonly turn: number;
  readonly tilt: number;
  readonly open: number;
  readonly lift: number;
  readonly right: V;
  readonly left: V;
  readonly flat: number;
  readonly pour: number;
  readonly show: number;
  readonly full: number;
  readonly toss: number;
  readonly hush: number;
  readonly glass: V;
};

const ONE = vec(1, 1, 1);
const GRIP = 5;
const NECK = 33;
const SHOULDER = 16.5;

function turned(x: number, y: number, z: number): THREE.Quaternion {
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, "YXZ"));
}

function limb(from: THREE.Vector3, to: THREE.Vector3, palm: THREE.Vector3): THREE.Matrix4 {
  const y = from.clone().sub(to).normalize();
  const x = y.clone().cross(palm).normalize();
  const z = x.clone().cross(y);
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(from);
}

function elbow(from: THREE.Vector3, hand: THREE.Vector3, pole: THREE.Vector3): THREE.Vector3 {
  const way = hand.clone().sub(from);
  const far = Math.min(ARM * 1.995, way.length());
  way.normalize();
  const out = pole.clone().addScaledVector(way, -pole.dot(way)).normalize();
  const high = Math.sqrt(Math.max(0, ARM * ARM - (far / 2) ** 2));
  return from
    .clone()
    .addScaledVector(way, far / 2)
    .addScaledVector(out, high);
}

export function rootOf({ side, z }: Guest): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationY((-side * Math.PI) / 2).setPosition(side * FAR, 0, z);
}

export function bend(bones: readonly THREE.Matrix4[], root: THREE.Matrix4, pose: Pose): void {
  const hip = new THREE.Matrix4()
    .compose(vec(0, -20 + pose.lift, 0), turned(pose.lean, 0, pose.sway), ONE)
    .multiply(new THREE.Matrix4().makeTranslation(0, 20, 0));
  const neck = new THREE.Matrix4().compose(
    vec(0, NECK, 0),
    turned(pose.nod, pose.turn, pose.tilt),
    ONE,
  );
  const jaw = new THREE.Matrix4()
    .makeTranslation(0, 9.2, 10.4)
    .scale(vec(1, Math.max(0.02, pose.open), Math.max(0.1, Math.min(1, pose.open * 3))));
  const put = (i: number, m: THREE.Matrix4): void => {
    pick(bones, i).copy(root).multiply(m);
  };
  put(0, hip);
  put(1, hip.clone().multiply(neck));
  put(2, hip.clone().multiply(neck).multiply(jaw));
  for (const d of [-1, 1] as const) {
    const held = vec(...(d < 0 ? pose.right : pose.left));
    const palm = vec(-d * (1 - pose.flat), -pose.flat, 0.15).normalize();
    if (d > 0 && pose.hush > 0) {
      const face = hip.clone().multiply(neck);
      held.lerp(vec(2, 8.2, 13).applyMatrix4(face), pose.hush);
      palm.lerp(vec(-0.25, 0, -1).transformDirection(face), pose.hush).normalize();
    }
    const shoulder = vec(d * SHOULDER, 26, 0).applyMatrix4(hip);
    const hand = held.clone().addScaledVector(palm, -GRIP);
    const bent = elbow(shoulder, hand, vec(d * 0.75, -1, -0.35));
    const first = d < 0 ? 3 : 5;
    put(first, limb(shoulder, bent, palm));
    const fore = limb(bent, hand, palm);
    put(first + 1, fore);
    if (d > 0) continue;
    const at = vec(0, -ARM, GRIP)
      .applyMatrix4(fore)
      .lerp(vec(...pose.glass), pose.toss);
    const size = Math.max(0.001, pose.show);
    const cup = new THREE.Matrix4().compose(at, turned(pose.pour, 0, 0), vec(size, size, size));
    put(7, cup);
    put(
      8,
      cup
        .clone()
        .multiply(
          new THREE.Matrix4().makeScale(1, Math.max(0.001, pose.full), 1).setPosition(0, -5.8, 0),
        ),
    );
  }
}
