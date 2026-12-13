import * as THREE from "three";
import { bake, keepLive } from "../core/bake";
import { indices } from "../core/range";
import { eyeTexture } from "./fight-eye";

const HIGH = 3.6;

export type EyeLamp = {
  readonly group: THREE.Group;
  look(open: number, time: number, at: THREE.Vector3): void;
};

export function createEyeLamp(): EyeLamp {
  const steel = new THREE.MeshStandardMaterial({
    color: 0x9aa2a8,
    metalness: 0.6,
    roughness: 0.35,
  });
  const lamp = new THREE.Group();
  lamp.position.set(0, 2.8, -0.5);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, HIGH + 0.2, 8), steel);
  post.position.set(0, HIGH / 2 - 2.8, -2.4);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 2.5), steel);
  beam.position.set(0, HIGH - 2.8 + 0.15, -1.2);
  lamp.add(post, beam);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, HIGH - 2.8, 8), steel);
  arm.position.y = (HIGH - 2.8) / 2 + 0.2;
  lamp.add(arm);
  const dish = new THREE.Group();
  dish.rotation.x = -0.55;
  lamp.add(dish);
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 24, 8, 0, Math.PI * 2, 0, 0.9),
    new THREE.MeshStandardMaterial({
      color: 0xc9d1d8,
      emissive: 0x6a5434,
      metalness: 0.4,
      roughness: 0.35,
      side: THREE.DoubleSide,
    }),
  );
  shell.position.y = -0.42;
  dish.add(shell);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.05, 6, 24), steel);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.1;
  dish.add(rim);
  const glow = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.2, 1.9, 1.3),
    toneMapped: false,
  });
  for (const k of indices(0, 8)) {
    const a = (k / 8) * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 6), glow);
    bulb.position.set(Math.cos(a) * 0.48, 0.05, Math.sin(a) * 0.48);
    dish.add(bulb);
  }
  const eyeMat = new THREE.MeshBasicMaterial({ map: eyeTexture(), toneMapped: false });
  const lidMat = new THREE.MeshStandardMaterial({
    color: 0x8e979e,
    metalness: 0.7,
    roughness: 0.3,
    side: THREE.DoubleSide,
  });
  const eyes: { ball: THREE.Mesh; top: THREE.Mesh; low: THREE.Mesh }[] = [];
  for (const side of [-1, 1]) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), eyeMat);
    ball.position.set(side * 0.2, 0.02, 0.05);
    ball.rotation.y = -Math.PI / 2;
    const top = new THREE.Mesh(
      new THREE.SphereGeometry(0.162, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      lidMat,
    );
    const low = new THREE.Mesh(
      new THREE.SphereGeometry(0.162, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      lidMat,
    );
    low.rotation.x = Math.PI;
    const socket = new THREE.Group();
    socket.position.copy(ball.position);
    socket.rotation.x = Math.PI / 2;
    ball.position.set(0, 0, 0);
    socket.add(ball, top, low);
    dish.add(socket);
    eyes.push({ ball, top, low });
  }
  for (const e of eyes) keepLive(e.ball.parent ?? e.ball);
  bake(dish);
  const local = new THREE.Vector3();
  return {
    group: lamp,
    look(open, time, at) {
      const k = Math.min(1, Math.max(0, open));
      const shiver = k > 0 && k < 1 ? 0.03 * Math.sin(time * 70) : 0;
      for (const e of eyes) {
        e.top.rotation.x = -1.25 * k + shiver;
        e.low.rotation.x = Math.PI + 0.7 * k;
        const socket = e.ball.parent;
        if (!socket) continue;
        local.copy(at);
        socket.worldToLocal(local);
        e.ball.rotation.set(
          Math.atan2(-local.y, Math.hypot(local.x, local.z)) * 0.6,
          Math.atan2(local.x, local.z) * 0.6 - Math.PI / 2,
          0,
        );
      }
    },
  };
}
