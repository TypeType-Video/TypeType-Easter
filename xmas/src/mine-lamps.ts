import * as THREE from "three";
import { type Burrow, HATCH_Z, HOLE } from "./burrow";
import type { Door } from "./door";
import { createLamps, type Lamps } from "./lamps/lamps";
import type { Path } from "./path";

const BOARD = 0.035;
const ASIDE = 0.1;
const BESIDE = 0.12;
const INSIDE = 0.14;

type Looks = { readonly timber: THREE.Material; readonly iron: THREE.Material };

export function hangLamps(
  scene: THREE.Object3D,
  path: Path,
  burrow: Burrow,
  door: Door,
  { timber, iron }: Looks,
  solids: THREE.Mesh[],
): Lamps {
  const lamps = createLamps(scene, iron);
  const board = (x: number, y: number, z: number, wide: number): number => {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(wide, BOARD, 0.11), timber);
    plank.castShadow = true;
    plank.position.set(x, y - BOARD / 2, z);
    scene.add(plank);
    solids.push(plank);
    return y - BOARD - 0.012;
  };

  const beam = path.beams[0];
  if (beam) {
    const x = path.centerX(beam.z) + ASIDE;
    const y = path.ceilingY(beam.z) - beam.drop + ASIDE * Math.sin(beam.tilt) - 0.012;
    lamps.hang({ at: new THREE.Vector3(x, y, beam.z), length: 0.46, power: 1.6 });
  }

  const over = HATCH_Z - HOLE + INSIDE;
  const x = burrow.hatchX + BESIDE;
  const wide = 2 * path.halfWidth(over) + 0.5;
  const y = board(path.centerX(over), path.ceilingY(over) - 0.02, over, wide);
  lamps.hang({ at: new THREE.Vector3(x, y, over), length: 0.34, power: 4.4, far: true });

  const before = door.z + 0.55;
  const low = board(door.centerX, burrow.overhead(before) + 0.02, before, 0.9);
  lamps.hang({ at: new THREE.Vector3(door.centerX + 0.12, low, before), length: 0.13, power: 0.9 });
  return lamps;
}
