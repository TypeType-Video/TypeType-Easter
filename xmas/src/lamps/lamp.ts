import * as THREE from "three";
import { BODY_LAYER } from "../player-layer";
import { bulbLook, bulbMesh, cloth } from "./bulb-look";
import { type BulbShape, cordOf } from "./bulb-shape";
import type { Pendulum } from "./pendulum";

const SIZE = 0.46;
const SHADOW = 256;
export const RADIUS = 0.1 * SIZE;

export type Hook = {
  readonly at: THREE.Vector3;
  readonly length: number;
  readonly power: number;
  readonly far?: boolean;
};

export type Lamp = Hook & {
  readonly swing: THREE.Group;
  readonly light: THREE.PointLight;
  readonly look: ReturnType<typeof bulbLook>;
  readonly bulb: THREE.Vector3;
  pendulum: Pendulum | null;
  struck: number;
  combo: number;
  flicker: number;
  leaning: number;
};

export function buildLamp(
  scene: THREE.Object3D,
  shape: BulbShape,
  hook: Hook,
  iron: THREE.Material,
): Lamp {
  const swing = new THREE.Group();
  swing.position.copy(hook.at);
  const look = bulbLook();
  const body = bulbMesh(shape, look);
  body.scale.setScalar(SIZE);
  body.position.y = -hook.length;
  const cord = new THREE.Mesh(cordOf(hook.length / SIZE, 0.0125), cloth);
  body.add(cord);
  const light = new THREE.PointLight(0xffa860, hook.power, 7, hook.far ? 0.7 : 1.8);
  light.position.y = -hook.length;
  light.layers.enable(BODY_LAYER);
  if (hook.far) {
    light.castShadow = true;
    light.shadow.mapSize.set(SHADOW, SHADOW);
    light.shadow.camera.near = 0.03;
    light.shadow.camera.far = 6;
    light.shadow.radius = 2.5;
    light.shadow.bias = -0.004;
    light.shadow.autoUpdate = false;
    light.shadow.needsUpdate = true;
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0035, 8, 18), iron);
  ring.position.copy(hook.at);
  ring.position.y += 0.004;
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.03, 8), iron);
  screw.position.copy(hook.at);
  screw.position.y += 0.03;
  swing.add(body, light);
  scene.add(swing, ring, screw);
  return {
    ...hook,
    swing,
    light,
    look,
    bulb: hook.at.clone().setY(hook.at.y - hook.length),
    pendulum: null,
    struck: -1,
    combo: 0,
    flicker: 0,
    leaning: 0,
  };
}
