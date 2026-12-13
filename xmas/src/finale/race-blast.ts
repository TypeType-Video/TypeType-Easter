import * as THREE from "three";
import { createFireball } from "./race-fireball";
import type { Prop } from "./race-props";
import type { RaceWorld } from "./race-world";

const DRAG = 0.8;
const REACH = 4.2;
const FADE = 4.5;

export type Blast = {
  readonly age: number;
  readonly group: THREE.Group;
  explode(w: RaceWorld, p: Prop): void;
  update(dt: number): void;
  reset(): void;
};

const at = new THREE.Vector3();
const push = new THREE.Vector3();

export function createBlast(): Blast {
  const group = new THREE.Group();
  const fire = createFireball();
  const light = new THREE.PointLight(0xff8a30, 0, 16, 1.4);
  const wave = new THREE.Mesh(
    new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, depthWrite: false }),
  );
  wave.visible = false;
  group.add(fire.mesh, light, wave);
  const state = { t: 9, drift: 0 };
  return {
    group,
    get age() {
      return state.t;
    },
    explode({ props, player, sparks, state: run, sfx }, p) {
      const { x, y, z } = p.body.translation();
      const drift = -player.v * 1.04;
      at.set(x, Math.max(0.4, y), z);
      props.vanish(p);
      fire.burst(at, drift);
      light.position.copy(at).setY(1.1);
      wave.position.set(x, 0.03, z);
      state.t = 0;
      state.drift = drift;
      for (const side of [-1, 0, 1]) sparks.burst(at.x, at.y, at.z, side, player.v * 0.8);
      const near = Math.max(0, 1 - Math.abs(z - player.z) / 30);
      run.jolt += (x > player.x ? -0.5 : 0.5) * near;
      sfx.blast(near);
      for (const q of props.list) {
        const t = q.body.translation();
        push.set(t.x - x, 0, t.z - z);
        const far = push.length();
        if (far > REACH) continue;
        push.normalize().setY(0.9);
        push.multiplyScalar(q.mass * 6.5 * (1 - far / REACH));
        q.body.applyImpulse(push, true);
        q.body.applyTorqueImpulse(push.set(push.z, 0, -push.x).multiplyScalar(0.2), true);
      }
    },
    update(dt) {
      fire.update(dt);
      if (state.t > 1) return;
      state.t += dt;
      state.drift *= Math.exp(-DRAG * dt);
      light.position.z += state.drift * dt;
      light.intensity = 38 * Math.exp(-FADE * state.t);
      const k = Math.min(1, state.t / 0.4);
      wave.visible = k < 1;
      wave.position.z += state.drift * dt;
      wave.scale.setScalar(0.3 + 3.4 * Math.sqrt(k));
      wave.material.opacity = 0.85 * (1 - k);
    },
    reset() {
      state.t = 9;
      light.intensity = 0;
      wave.visible = false;
      fire.reset();
    },
  };
}
