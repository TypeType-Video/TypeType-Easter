import * as THREE from "three";
import { keepLive } from "../core/bake";
import { indices } from "../core/range";

const SHIFT = -1.6;
const STEPS_FROM = 4.4;

export type RoofStairs = {
  readonly group: THREE.Group;
  update(time: number): void;
};

function block(w: number, h: number, d: number, color: number): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.85 }),
  );
}

function glowing(w: number, h: number, color: THREE.Color): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ color, toneMapped: false }),
  );
}

export function createRoofStairs(): RoofStairs {
  const group = new THREE.Group();
  group.position.x = SHIFT;
  const house = block(4.6, 3.4, 2.8, 0x8e4a47);
  house.position.set(7.6, 1.7, -2.8);
  const roof = block(4.9, 0.18, 3.1, 0x53253d);
  roof.position.set(7.6, 3.45, -2.8);
  group.add(house, roof);
  const opening = glowing(1.0, 1.9, new THREE.Color(2.4, 1.6, 0.8));
  opening.position.set(6.3, 0.62 + 0.95, -1.39);
  const leaf = block(0.06, 1.9, 0.95, 0x2a2a36);
  leaf.position.set(5.82, 0.62 + 0.95, -0.95);
  leaf.rotation.y = 0.5;
  group.add(opening, leaf);
  const above = new THREE.PointLight(0xf8bb6e, 14, 7, 1.4);
  above.position.set(6.3, 2.9, -0.9);
  const spill = new THREE.PointLight(0xeb9960, 6, 4, 1.5);
  spill.position.set(6.3, 1.2, -0.6);
  const sconce = glowing(0.4, 0.12, new THREE.Color(2.2, 1.7, 1.0));
  sconce.position.set(6.3, 2.85, -1.38);
  group.add(above, spill, sconce);
  const landing = block(1.9, 0.1, 1.0, 0x6a7fa1);
  landing.position.set(6.3, 0.57, -0.9);
  group.add(landing);
  const steel = new THREE.MeshStandardMaterial({ color: 0x7793ba, roughness: 0.6 });
  const tread = new THREE.BoxGeometry(0.34, 0.06, 0.9);
  for (const k of indices(0, 4)) {
    const step = new THREE.Mesh(tread, steel);
    step.position.set(STEPS_FROM + 0.36 * k, 0.12 + 0.15 * k, -0.9);
    group.add(step);
  }
  const rail = block(2.2, 0.05, 0.05, 0x7793ba);
  rail.position.set(5.0, 1.35, -0.43);
  rail.rotation.z = 0.35;
  group.add(rail);
  for (const x of [4.2, 5.6, 7.2]) {
    const post = block(0.05, 1.0, 0.05, 0x7793ba);
    post.position.set(x, x < 5 ? 0.6 : 1.1, -0.43);
    group.add(post);
  }
  const box = block(0.36, 0.3, 0.12, 0xfdfdfb);
  box.position.set(7.35, 1.9, -1.35);
  const cross = block(0.2, 0.06, 0.02, 0xd8343c);
  cross.position.set(7.35, 1.9, -1.28);
  const crossUp = block(0.06, 0.2, 0.02, 0xd8343c);
  crossUp.position.copy(cross.position);
  const extinguisher = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.5, 10),
    new THREE.MeshStandardMaterial({ color: 0xd8343c, roughness: 0.5 }),
  );
  extinguisher.position.set(5.35, 0.9, -1.3);
  const sign = new THREE.Mesh(
    new THREE.CircleGeometry(0.2, 3),
    new THREE.MeshStandardMaterial({ color: 0xf8bb6e, roughness: 0.7 }),
  );
  sign.rotation.z = Math.PI / 2;
  sign.position.set(8.6, 2.2, -1.39);
  group.add(box, cross, crossUp, extinguisher, sign);
  keepLive(leaf);
  return {
    group,
    update(time) {
      const flicker = Math.sin(time * 23) > 0.97 ? 0.55 : 1;
      above.intensity = 14 * flicker;
      leaf.rotation.y = 0.5 + 0.04 * Math.sin(time * 0.7);
    },
  };
}
