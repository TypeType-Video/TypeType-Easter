import * as THREE from "three";
import type { Burrow } from "./burrow";
import { smooth } from "./core/ease";
import { mergeParts } from "./core/merge";
import type { Random } from "./core/random";
import { indices } from "./core/range";
import { lipGeometry, PLANK } from "./door-flesh";
import { DOOR_Z, fleshMeatMaterial } from "./flesh-earth";
import { sunken } from "./sky-light";
import type { Surface } from "./surface";
import { traceDoor } from "./traces/underground";

const OPEN_ANGLE = 1.47;
const OPEN_SECONDS = 2.4;
const CLOSE_SECONDS = 2.2;
const REACH = 1.25;

export type Door = {
  readonly z: number;
  readonly open: number;
  readonly waiting: boolean;
  readonly centerX: number;
  aimed(camera: THREE.Camera): boolean;
  pull(): boolean;
  unlock(): void;
  update(dt: number): "gave" | "opened" | "closed" | null;
};

function doorLeaf(
  width: number,
  height: number,
  wood: THREE.MeshStandardMaterial,
  iron: THREE.Material,
  random: Random,
): [THREE.Mesh, THREE.Mesh] {
  const planks: THREE.BufferGeometry[] = [];
  const count = 5;
  for (const i of indices(0, count)) {
    const w = width / count - 0.006;
    const h = height - random() * 0.03;
    const plank = new THREE.BoxGeometry(w, h, PLANK, 1, 6, 1);
    const pos = plank.getAttribute("position");
    for (const k of indices(0, pos.count))
      pos.setZ(k, pos.getZ(k) + Math.sin(pos.getY(k) * 9 + i) * 0.002);
    plank.computeVertexNormals();
    plank.translate((i + 0.5) * (width / count), h / 2, PLANK / 2 + (random() - 0.5) * 0.004);
    planks.push(plank);
  }
  for (const at of [0.22, 0.74]) {
    const batten = new THREE.BoxGeometry(width - 0.04, 0.07, 0.022);
    batten.translate(width / 2, height * at, -0.011);
    planks.push(batten);
  }
  const soaked = sunken(wood.clone());
  soaked.color.set(0x5e4430);
  soaked.roughness = 1;
  const boards = new THREE.Mesh(mergeParts(planks, "door plank"), soaked);
  const straps: THREE.BufferGeometry[] = [];
  for (const at of [0.2, 0.76]) {
    const strap = new THREE.BoxGeometry(width * 0.78, 0.032, 0.006);
    strap.translate(width * 0.39 + 0.01, height * at, PLANK + 0.003);
    straps.push(strap);
    for (const n of indices(0, 4)) {
      const nail = new THREE.SphereGeometry(0.006, 6, 4);
      nail.translate(0.04 + n * width * 0.22, height * at, PLANK + 0.007);
      straps.push(nail);
    }
  }
  const ring = new THREE.TorusGeometry(0.03, 0.005, 6, 18);
  ring.translate(width - 0.07, height * 0.5 - 0.03, PLANK + 0.012);
  const plate = new THREE.CylinderGeometry(0.014, 0.014, 0.008, 10);
  plate.rotateX(Math.PI / 2);
  plate.translate(width - 0.07, height * 0.5, PLANK + 0.004);
  straps.push(ring, plate);
  const metal = new THREE.Mesh(
    mergeParts(
      straps.map((g) => g.toNonIndexed()),
      "door strap",
    ),
    iron,
  );
  return [boards, metal];
}

export function createDoor(
  scene: THREE.Object3D,
  burrow: Burrow,
  surface: Surface,
  wood: THREE.MeshStandardMaterial,
  iron: THREE.Material,
  random: Random,
): Door {
  const floor = burrow.floorY(DOOR_Z);
  const ceiling = burrow.ceilingY(DOOR_Z);
  const cx = burrow.centerX(DOOR_Z);
  const width = Math.min(0.62, burrow.halfWidth(DOOR_Z) * 2 * 0.74);
  const height = Math.min(0.8, (ceiling - floor) * 0.78);
  const bottom = floor + 0.015;
  const cy = bottom + height / 2;
  const meat = fleshMeatMaterial();

  const hinge = new THREE.Group();
  hinge.position.set(cx - width / 2, bottom, DOOR_Z);
  hinge.add(...doorLeaf(width, height, wood, iron, random));
  hinge.add(traceDoor(width, height, PLANK + 0.006));

  const lips = new THREE.Mesh(
    lipGeometry(surface, cx, cy, width / 2 - 0.016, height / 2 - 0.016, random),
    meat,
  );
  scene.add(hinge, lips);

  const live: {
    state: "shut" | "stuck" | "swinging" | "open" | "closing";
    time: number;
    open: number;
    torn: boolean;
    locked: boolean;
  } = { state: "shut", time: 0, open: 0, torn: false, locked: true };
  const centre = new THREE.Vector3(cx, cy, DOOR_Z);
  const towards = new THREE.Vector3();
  const forward = new THREE.Vector3();
  return {
    z: DOOR_Z,
    centerX: cx,
    get open() {
      return live.open;
    },
    get waiting() {
      return live.state === "stuck" && live.locked;
    },
    aimed(camera) {
      if (live.state !== "shut" && live.state !== "open") return false;
      camera.getWorldPosition(towards);
      if (towards.distanceTo(centre) > REACH) return false;
      camera.getWorldDirection(forward);
      return towards.sub(centre).negate().normalize().dot(forward) > 0.5;
    },
    pull() {
      if (live.state !== "shut" && live.state !== "open") return false;
      live.state = live.state === "open" ? "closing" : live.torn ? "swinging" : "stuck";
      live.time = 0;
      return true;
    },
    unlock() {
      live.locked = false;
    },
    update(dt) {
      if (live.state === "shut" || live.state === "open") return null;
      live.time += dt;
      if (live.state === "stuck") {
        hinge.rotation.y =
          0.035 * Math.max(0, Math.sin(live.time * 9)) * smooth(Math.min(1, live.time / 0.9));
        if (live.time < 0.8 || live.locked) return null;
        live.state = "swinging";
        live.torn = true;
        live.time = 0;
        return "gave";
      }
      if (live.state === "closing") {
        const t = Math.min(1, live.time / CLOSE_SECONDS);
        live.open = 1 - smooth(t);
        hinge.rotation.y = OPEN_ANGLE * live.open;
        if (t < 1) return null;
        live.state = "shut";
        return "closed";
      }
      const t = Math.min(1, live.time / OPEN_SECONDS);
      live.open = Math.max(live.open, 1 - (1 - t) ** 2.4);
      hinge.rotation.y = OPEN_ANGLE * live.open;
      if (t < 1) return null;
      live.state = "open";
      return "opened";
    },
  };
}
