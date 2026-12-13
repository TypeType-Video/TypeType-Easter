import * as THREE from "three";
import { type Path, STAIR_END } from "../path";
import { bulbLight, hungBulb, LIGHTS } from "./bulb";
import { crayon } from "./crayon";

const BULB_Z = STAIR_END - 4.2;

export function traceMine(scene: THREE.Object3D, path: Path): void {
  const beam = path.beams.find((b) => b.z < BULB_Z);
  if (!beam) return;
  const bulb = hungBulb(LIGHTS.yellow, 0.22, bulbLight(LIGHTS.yellow, 0.9));
  bulb.position.set(
    path.centerX(beam.z) + path.halfWidth(beam.z) * 0.45,
    path.ceilingY(beam.z) - beam.drop - 0.24,
    beam.z + beam.thick * 0.6,
  );
  scene.add(bulb);
}

export function traceHatch(hole: number, out: number): THREE.Mesh {
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), crayon("sun", 0.6));
  sun.rotation.x = -Math.PI / 2;
  sun.position.set(-0.04, out, hole * 0.92);
  return sun;
}

export function traceDoor(width: number, height: number, out: number): THREE.Mesh {
  const fir = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), crayon("fir", 0.8));
  fir.position.set(width * 0.46, height * 0.48, out);
  return fir;
}
