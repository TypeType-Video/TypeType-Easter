import * as THREE from "three";
import { bake, keepLive } from "../core/bake";
import { indices } from "../core/range";

export const PARAPET_Z = -3.2;
const STEAM = 14;

export type RoofProps = {
  readonly group: THREE.Group;
  update(dt: number, time: number): void;
};

function paint(color: number, emissive = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.8 });
}

function box(w: number, h: number, d: number, m: THREE.Material): THREE.Mesh {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
}

function parapet(group: THREE.Group, concrete: THREE.Material, steel: THREE.Material): void {
  const wall = box(22, 0.9, 0.35, concrete);
  wall.position.set(0, 0.45, PARAPET_Z);
  const cap = box(22, 0.08, 0.45, steel);
  cap.position.set(0, 0.94, PARAPET_Z);
  const rail = box(22, 0.05, 0.05, steel);
  rail.position.set(0, 1.35, PARAPET_Z);
  group.add(wall, cap, rail);
  for (const k of indices(0, 23)) {
    const post = box(0.05, 0.45, 0.05, steel);
    post.position.set(-11 + k, 1.15, PARAPET_Z);
    group.add(post);
  }
}

function coolers(group: THREE.Group, metal: THREE.Material, dark: THREE.Material): THREE.Group[] {
  const blade = new THREE.BoxGeometry(0.5, 0.07, 0.02);
  return [
    [-3.4, -2.5],
    [2.9, -2.6],
    [-6.2, -2.3],
  ].map(([x = 0, z = 0]) => {
    const body = box(1.1, 0.85, 0.7, metal);
    body.position.set(x, 0.43, z);
    const grille = new THREE.Mesh(new THREE.CircleGeometry(0.3, 12), dark);
    grille.position.set(x, 0.45, z + 0.351);
    const fan = new THREE.Group();
    fan.position.set(x, 0.45, z + 0.36);
    for (const k of indices(0, 3)) {
      const b = new THREE.Mesh(blade, metal);
      b.rotation.z = (k * Math.PI) / 3;
      fan.add(b);
    }
    group.add(body, grille, fan);
    return fan;
  });
}

function puffTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const g = canvas.getContext("2d");
  if (g) {
    const soft = g.createRadialGradient(16, 16, 2, 16, 16, 16);
    soft.addColorStop(0, "rgba(255,255,255,1)");
    soft.addColorStop(0.6, "rgba(255,255,255,0.45)");
    soft.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = soft;
    g.fillRect(0, 0, 32, 32);
  }
  return new THREE.CanvasTexture(canvas);
}

export function createRoofProps(): RoofProps {
  const group = new THREE.Group();
  const concrete = paint(0x44577f);
  const steel = paint(0x7793ba);
  const metal = paint(0x6a7fa1);
  const dark = paint(0x121c43);
  parapet(group, concrete, steel);
  const fans = coolers(group, metal, dark);
  const mast = box(0.08, 5.2, 0.08, steel);
  mast.position.set(-8.2, 2.6, PARAPET_Z - 0.6);
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xd8343c, toneMapped: false }),
  );
  beacon.position.set(-8.2, 5.25, PARAPET_Z - 0.6);
  group.add(mast, beacon);
  const lamps = [-5, 2.15].map((x) => {
    const pole = box(0.07, 2.6, 0.07, dark);
    pole.position.set(x, 1.3, -2.3);
    const head = box(0.35, 0.12, 0.2, dark);
    head.position.set(x, 2.62, -2.2);
    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.05, 0.12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 1.0), toneMapped: false }),
    );
    bulb.position.set(x, 2.54, -2.2);
    const light = new THREE.PointLight(0xf8bb6e, 7, 6, 1.6);
    light.position.set(x, 2.4, -2.0);
    group.add(pole, head, bulb, light);
    return light;
  });
  const puff = new THREE.SpriteMaterial({
    map: puffTexture(),
    color: 0xbed4e7,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  });
  const steam = Array.from({ length: STEAM }, (_, k) => {
    const s = new THREE.Sprite(puff.clone());
    s.userData.seed = k / STEAM;
    group.add(s);
    return s;
  });
  for (const fan of fans) bake(fan);
  keepLive(beacon, ...fans, ...steam);
  return {
    group,
    update(dt, time) {
      for (const fan of fans) fan.rotation.z -= dt * 9;
      beacon.visible = time % 1.6 < 0.25;
      lamps.forEach((light, i) => {
        light.intensity = 7 + (i === 1 && Math.sin(time * 37) > 0.93 ? -4 : 0);
      });
      steam.forEach((s, k) => {
        const life = (time * 0.22 + Number(s.userData.seed)) % 1;
        const vent = k % 2 === 0 ? -3.4 : 2.9;
        s.position.set(vent + Math.sin(time + k) * 0.15 + life * 0.5, 0.95 + life * 1.8, -2.55);
        s.scale.setScalar(0.18 + life * 0.45);
        if (s.material instanceof THREE.SpriteMaterial) s.material.opacity = 0.55 * (1 - life);
      });
    },
  };
}
