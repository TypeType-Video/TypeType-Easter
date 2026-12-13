import * as THREE from "three";
import { drawReady } from "../core/prepare";
import { later } from "../core/rush";
import { sheetOf } from "../core/sheet";
import type { FleshMaps } from "./flesh-maps";
import { COLOUR, FINE, RELIEF, SHEEN, SLOPE } from "./mucosa-glsl";

const SIZE = 1024;

export type MucosaTone = {
  readonly high: THREE.Color;
  readonly low: THREE.Color;
  readonly vessel: THREE.Color;
};

export const GASTRIC_TONE: MucosaTone = {
  high: new THREE.Color(0xd4836a),
  low: new THREE.Color(0x7a1f1c),
  vessel: new THREE.Color(0x8c1420),
};

const VERTEX =
  "varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

function smoothed(type: THREE.TextureDataType): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(SIZE, SIZE, {
    type,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: 8,
  });
}

function exact(): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(SIZE, SIZE, {
    type: THREE.FloatType,
    depthBuffer: false,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  });
}

export async function mucosaMaps(
  renderer: THREE.WebGLRenderer,
  tone: MucosaTone,
  seed: number,
): Promise<FleshMaps> {
  const relief = exact();
  const fine = exact();
  const uniforms = {
    uSeed: { value: seed },
    uHigh: { value: tone.high },
    uLow: { value: tone.low },
    uVessel: { value: tone.vessel },
    uRelief: { value: relief.texture },
    uFine: { value: fine.texture },
  };
  const lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const bake = async (fragmentShader: string, target: THREE.WebGLRenderTarget): Promise<void> => {
    const material = new THREE.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: VERTEX,
      fragmentShader,
    });
    await drawReady(renderer, sheetOf(material), [{ camera: lens, target }]);
    material.dispose();
  };
  const maps = {
    map: smoothed(THREE.HalfFloatType),
    normal: smoothed(THREE.UnsignedByteType),
    rough: smoothed(THREE.UnsignedByteType),
  };
  await later(async () => {
    await bake(RELIEF, relief);
    await bake(FINE, fine);
    await bake(COLOUR, maps.map);
    await bake(SLOPE, maps.normal);
    await bake(SHEEN, maps.rough);
    relief.dispose();
    fine.dispose();
  });
  return { map: maps.map.texture, normal: maps.normal.texture, rough: maps.rough.texture };
}
