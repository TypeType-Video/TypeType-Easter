import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { materialAs } from "../core/material-of";
import { must } from "../core/must";
import type { Palm } from "../human/human-hands";
import type { Liquid } from "../organ-body";
import { BLOOD_ABSORB } from "./blood-material";
import { createBloodStream } from "./blood-stream";
import type { Vessel } from "./vessel";

const MIRROR_SCALE = 0.5;
const UNDER_SCALE = 0.5;
const DRAINS = 2.9;

const flows = ({ mesh, closed }: Vessel): boolean => mesh.visible && closed < 1;

export type Bleeding = {
  readonly meshes: THREE.Object3D[];
  prime(): Promise<void>;
  update(
    dt: number,
    time: number,
    x: number,
    z: number,
    hands: readonly Palm[],
  ): Liquid | undefined;
};

export function createBleeding(
  renderer: THREE.WebGLRenderer,
  vessels: readonly Vessel[],
): Bleeding {
  renderer.transmissionResolutionScale = UNDER_SCALE;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2()).multiplyScalar(MIRROR_SCALE);
  const reflector = new Reflector(new THREE.PlaneGeometry(4, 4), {
    textureWidth: Math.round(size.x),
    textureHeight: Math.round(size.y),
    clipBias: 0.003,
    multisample: 0,
  });
  reflector.rotateX(-Math.PI / 2);
  reflector.frustumCulled = false;
  reflector.visible = false;
  const own = materialAs(reflector, THREE.ShaderMaterial);
  const textureMatrix = must(own.uniforms.textureMatrix, "mirror matrix");
  own.colorWrite = false;
  own.depthWrite = false;
  own.transparent = true;
  const mirror = {
    map: { value: reflector.getRenderTarget().texture },
    matrix: { value: new THREE.Matrix4() },
  };
  const streams = vessels.map((vessel) => ({
    vessel,
    stream: createBloodStream(renderer, vessel, mirror),
  }));
  const reflect = reflector.onBeforeRender.bind(reflector);
  reflector.onBeforeRender = (...args) => {
    for (const { stream } of streams) stream.mesh.visible = false;
    reflect(...args);
    for (const { vessel, stream } of streams) stream.mesh.visible = flows(vessel);
  };
  const toLocal = new THREE.Matrix4();
  reflector.onAfterRender = () => {
    if (!(textureMatrix.value instanceof THREE.Matrix4)) return;
    mirror.matrix.value
      .copy(textureMatrix.value)
      .multiply(toLocal.copy(reflector.matrixWorld).invert());
  };
  const at: THREE.Vector3[] = [];
  const liquid = { level: 0, absorb: BLOOD_ABSORB };
  const seen: { found: Liquid | undefined } = { found: undefined };
  return {
    meshes: [...streams.map(({ stream }) => stream.mesh), reflector],
    async prime() {
      for (const { stream } of streams) await stream.prime();
    },
    update(dt, time, x, z, hands) {
      at.length = 0;
      for (const hand of hands) at.push(hand.at);
      seen.found = undefined;
      for (const { vessel, stream } of streams) {
        stream.mesh.visible = flows(vessel);
        if (!flows(vessel)) continue;
        stream.mesh.position.y = -DRAINS * vessel.closed;
        stream.update(dt, time, z, at);
        const level = stream.levelAt(z);
        if (level !== null) seen.found = Object.assign(liquid, { level });
      }
      reflector.visible = seen.found !== undefined;
      if (seen.found) reflector.position.set(x, seen.found.level, z);
      return seen.found;
    },
  };
}
