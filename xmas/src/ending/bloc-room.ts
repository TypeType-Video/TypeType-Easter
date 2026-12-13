import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { drapes, drips, STEEL, surgeryTray, theatreLamp, tiles } from "./bloc-furniture";
import { drawPulse, monitor } from "./bloc-monitor";

export const EYE = new THREE.Vector3(0, 1.02, 0.12);
const LAMP = new THREE.Vector3(0.05, 2.35, 0.55);

export type BlocRoom = {
  readonly group: THREE.Group;
  readonly lamp: THREE.Object3D;
  update(time: number, rate: number): void;
  readonly tray: THREE.Object3D;
  readonly falling: THREE.Object3D[];
};

export function createBlocRoom(): BlocRoom {
  const group = new THREE.Group();
  const wall = new THREE.MeshStandardMaterial({ map: tiles(), roughness: 0.5 });
  const room = new THREE.Mesh(new THREE.BoxGeometry(7, 3.2, 8), wall);
  wall.side = THREE.BackSide;
  wall.map?.repeat.set(10, 5);
  room.position.set(0, 1.6, 1.2);
  room.receiveShadow = true;
  group.add(room);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 8),
    new THREE.MeshStandardMaterial({ color: 0x6f7f7a, roughness: 0.35 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.002, 1.2);
  floor.receiveShadow = true;
  group.add(floor);

  const table = new THREE.Group();
  const top = new THREE.Mesh(
    new RoundedBoxGeometry(0.6, 0.08, 2.1, 3, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x23282b, roughness: 0.7 }),
  );
  top.position.set(0, 0.86, 0.85);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.82, 20), STEEL);
  column.position.set(0, 0.41, 0.9);
  const pillow = new THREE.Mesh(
    new RoundedBoxGeometry(0.42, 0.08, 0.3, 3, 0.035),
    new THREE.MeshStandardMaterial({ color: 0xdfe6e2, roughness: 0.9 }),
  );
  pillow.position.set(0, 0.93, 0.05);
  table.add(top, column, pillow, drapes());
  group.add(table);

  const lamp = theatreLamp();
  lamp.position.copy(LAMP);
  group.add(lamp);
  const screen = monitor();
  screen.group.position.set(-0.85, 0, -0.55);
  screen.group.rotation.y = 0.7;
  group.add(screen.group);
  const iv = drips();
  iv.position.set(0.75, 0, -0.35);
  group.add(iv);

  const tray = surgeryTray();
  group.add(tray);

  group.add(new THREE.HemisphereLight(0xf2fbf6, 0x7a8c84, 2.4));
  const panel = new THREE.MeshBasicMaterial({ color: 0xf4fbff, toneMapped: false });
  for (const [x, z] of [
    [-1.4, -0.6],
    [1.4, -0.6],
    [-1.4, 2.4],
    [1.4, 2.4],
  ] as const) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6), panel);
    p.rotation.x = Math.PI / 2;
    p.position.set(x, 3.18, z);
    const light = new THREE.PointLight(0xf0f8ff, 6, 9, 1.2);
    light.position.set(x, 2.9, z);
    group.add(p, light);
  }
  return {
    group,
    lamp,
    tray,
    falling: [lamp, screen.group, tray, table],
    update(time, rate) {
      drawPulse(screen, time, rate);
    },
  };
}
