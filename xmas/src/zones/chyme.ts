import * as THREE from "three";
import type { Random } from "../core/random";
import type { Deep } from "../juice/deep";
import { createJuice } from "../juice/juice";
import type { Wetness } from "../juice/sounds";
import type { Surface } from "../surface";
import { drift, type Floating } from "./chyme-drift";
import { floatingPieces } from "./chyme-pieces";
import type { Stomach } from "./stomach";
import type { Whirl } from "./whirl";

const SIDES = 32;
const STEP = 0.05;
const PLUNGES = 2.5;
export type Chyme = {
  readonly surface: Surface;
  readonly heard: Wetness;
  readonly deep: Deep;
  levelAt(x: number, z: number): number;
  update(
    time: number,
    dt: number,
    push: number,
    pylorusZ: number,
    eye: THREE.Object3D,
    inside: boolean,
    speed: THREE.Vector3,
    hands: readonly THREE.Vector3[],
  ): void;
};

export function createChyme(
  scene: THREE.Scene,
  stomach: Stomach,
  whirl: Whirl,
  random: Random,
  skin: THREE.Texture,
  murk: THREE.Data3DTexture,
): Chyme {
  const near = stomach.start - 0.3;
  const far = stomach.pylorusZ() - 0.5;
  const heard: Wetness = { plunge: 0, whirl: 0, splash: 0, pop: 0, walked: 0, sunk: 0, breath: 0 };
  const juice = createJuice(stomach, whirl, skin, murk, random, (size) => {
    heard.pop = Math.max(heard.pop, size);
  });
  scene.add(...juice.objects);

  const soak = { value: stomach.liquidY };
  const { chunks, items, kinds, bits } = floatingPieces(scene, stomach, random, near, far, soak);
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const scale = new THREE.Vector3();
  const place = new THREE.Vector3();

  const state = { wet: false, whirled: false };

  const surface: Surface = {
    sides: SIDES,
    step: STEP,
    first: 0,
    last: (near - far) / STEP,
    ringOf: (z) => (near - z) / STEP,
    at(u, ring, p, n) {
      const z = near - ring * STEP;
      const a = (Math.PI * 2 * u) / SIDES;
      const r = stomach.halfWidthAt(z, stomach.centerY(z));
      p.set(stomach.centerX(z) + r * Math.sin(a), stomach.centerY(z) - r * Math.cos(a), z);
      n?.set(-Math.sin(a), Math.cos(a), 0);
    },
  };

  return {
    surface,
    heard,
    deep: juice.deep,
    levelAt: juice.levelAt,
    update(now, dt, push, pylorusZ, eye, inside, speed, hands) {
      const at = eye.position;
      const under = inside && at.y < juice.levelAt(at.x, at.z) - 0.02;
      if (inside && under !== state.wet) {
        const hard = Math.min(1, speed.length() / 2.6);
        if (under) juice.splash(at, hard * Math.max(hard, 0.3 * speed.length()));
        const fell = under && speed.y < -PLUNGES;
        if (fell) heard.plunge = 1;
        else heard.splash = under ? 0.35 + 0.65 * hard : 0.25;
        if (under)
          juice.fizz.burst(
            at,
            Math.round(150 * hard + 30 * Math.max(0, speed.length() - 2.6)),
            0.4,
            0.016,
          );
      }
      state.wet = under;
      heard.sunk += ((under ? 1 : 0) - heard.sunk) * (1 - Math.exp(-(under ? 14 : 4) * dt));
      if (at.z > near + 8 || at.z < far - 8) return;
      juice.update(dt, now, inside ? eye : null, hands);
      heard.breath = Math.max(heard.breath, juice.fizz.breath);
      if (whirl.strength > 0 && !state.whirled) {
        state.whirled = true;
        heard.whirl = 1;
      }
      soak.value = stomach.liquidY - whirl.drained;
      const placed = (item: Floating): number => {
        whirl.carry(item, dt);
        const level = juice.levelAt(item.x, item.z);
        drift(item, push * dt, dt, at, speed, pylorusZ, stomach, level);
        return item.y + (item.deep > 0 ? 0.03 * Math.sin(now * 0.3 + item.x * 9) : 0);
      };
      items.forEach((item, i) => {
        const tumble = item.deep > 0 ? now * 0.13 : 0;
        const y = placed(item) - item.size * 0.3 + 0.01 * Math.sin(now * 0.9 + item.bob);
        euler.set(
          item.tilt + tumble + 0.05 * Math.sin(now * 0.6 + item.bob),
          item.spin + now * 0.02,
          0.6 * tumble,
        );
        rotation.setFromEuler(euler);
        matrix.compose(place.set(item.x, y, item.z), rotation, scale.setScalar(item.size));
        chunks.setMatrixAt(i, matrix);
      });
      chunks.instanceMatrix.needsUpdate = true;
      for (const bit of bits) {
        const tumble = bit.deep > 0 ? now * 0.21 : 0;
        const y = placed(bit) - bit.sink * bit.size + 0.01 * Math.sin(now * 0.8 + bit.bob);
        euler.set(
          bit.tilt + tumble + 0.08 * Math.sin(now * 0.5 + bit.bob),
          bit.spin + now * 0.03,
          0.7 * tumble + 0.1 * Math.sin(now * 0.4 + bit.bob),
        );
        rotation.setFromEuler(euler);
        matrix.compose(place.set(bit.x, y, bit.z), rotation, scale.setScalar(bit.size));
        bit.mesh.setMatrixAt(bit.i, matrix);
      }
      for (const kind of kinds) kind.mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
