import * as THREE from "three";
import { HATCH_Z, HOLE } from "./burrow";
import { smooth } from "./core/ease";
import { floorY } from "./path";
import { traceHatch } from "./traces/underground";

const FRAME = 0.17;
const BOARD = 0.04;
const OPEN_ANGLE = Math.PI - 0.02;
export const FRAME_DEPTH = 0.17;
const OPEN_SECONDS = 2.1;
const CLOSE_SECONDS = 1.5;
const REACH = 1.5;

export type Hatch = {
  readonly open: boolean;
  readonly frame: readonly THREE.Mesh[];
  readonly board: THREE.Mesh;
  aimed(camera: THREE.Camera): boolean;
  pull(): boolean;
  update(dt: number): boolean;
  over(x: number, z: number): boolean;
};

export function createHatch(
  scene: THREE.Object3D,
  wood: THREE.Material,
  iron: THREE.Material,
  x: number,
): Hatch {
  const top = floorY(HATCH_Z) + 0.015;
  const frame = new THREE.Group();
  const outer = HOLE + FRAME;
  const bar = (w: number, d: number, px: number, pz: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, FRAME_DEPTH, d), wood);
    mesh.position.set(x + px, top - FRAME_DEPTH / 2, HATCH_Z + pz);
    return mesh;
  };
  const bars = [
    bar(2 * outer, FRAME, 0, -(HOLE + FRAME / 2)),
    bar(2 * outer, FRAME, 0, HOLE + FRAME / 2),
    bar(FRAME, 2 * HOLE, -(HOLE + FRAME / 2), 0),
    bar(FRAME, 2 * HOLE, HOLE + FRAME / 2, 0),
  ];
  frame.add(...bars);

  const hinge = new THREE.Group();
  hinge.position.set(x, top + BOARD / 2, HATCH_Z - HOLE);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2 * HOLE + 0.02, BOARD, 2 * HOLE + 0.02),
    wood,
  );
  board.position.set(0, 0, HOLE);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.006, 6, 16), iron);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, BOARD / 2 + 0.006, 2 * HOLE - 0.1);
  hinge.add(board, ring, traceHatch(HOLE, BOARD / 2 + 0.002));
  for (const part of [...bars, board]) part.castShadow = true;
  scene.add(frame, hinge);

  const live: { state: "shut" | "opening" | "open" | "closing"; time: number } = {
    state: "shut",
    time: 0,
  };
  const centre = new THREE.Vector3(x, top, HATCH_Z);
  const towards = new THREE.Vector3();
  const forward = new THREE.Vector3();

  return {
    frame: bars,
    board,
    get open() {
      return live.state === "open" || (live.state === "opening" && live.time > OPEN_SECONDS * 0.55);
    },
    aimed(camera) {
      if (live.state === "opening" || live.state === "closing") return false;
      camera.getWorldPosition(towards);
      const distance = towards.distanceTo(centre);
      if (distance > REACH) return false;
      camera.getWorldDirection(forward);
      return towards.sub(centre).negate().normalize().dot(forward) > 0.82;
    },
    pull() {
      if (live.state === "opening" || live.state === "closing") return false;
      live.state = live.state === "shut" ? "opening" : "closing";
      live.time = 0;
      return true;
    },
    update(dt) {
      if (live.state === "shut" || live.state === "open") return false;
      live.time += dt;
      if (live.state === "closing") {
        const t = Math.min(1, live.time / CLOSE_SECONDS);
        const lift = t < 0.55 ? 1 - 0.5 * smooth(t / 0.55) : 0.5 * (1 - ((t - 0.55) / 0.45) ** 2);
        hinge.rotation.x = -OPEN_ANGLE * lift;
        if (t < 1) return false;
        live.state = "shut";
        return true;
      }
      const t = Math.min(1, live.time / OPEN_SECONDS);
      const lift =
        t < 0.22
          ? 0.07 * smooth(t / 0.22)
          : t < 0.72
            ? 0.07 + 0.43 * smooth((t - 0.22) / 0.5)
            : 0.5 + 0.5 * ((t - 0.72) / 0.28) ** 2;
      hinge.rotation.x = -OPEN_ANGLE * lift;
      if (t < 1) return false;
      live.state = "open";
      return true;
    },
    over(px, pz) {
      const clear =
        live.state === "open" || (live.state === "opening" && live.time > OPEN_SECONDS * 0.6);
      return clear && Math.abs(px - x) < HOLE - 0.05 && Math.abs(pz - HATCH_Z) < HOLE - 0.05;
    },
  };
}
