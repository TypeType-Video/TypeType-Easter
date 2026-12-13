import * as THREE from "three";
import { settle } from "../core/ease";
import { speak } from "./race-act";
import { chaseEye } from "./race-eye";
import { FINISH } from "./race-hall";
import type { Racer } from "./race-racer";
import { duskAt, type RaceRoof, ROOF } from "./race-roof";
import { chairTurn, flail, IMPACT, layOut } from "./sprawl";

const DROP = ROOF + IMPACT.hips;
const SEATED = 0.55;
const FARTHEST = 22;
const HUB = 0.45;
const PACE = 1.55;

export type Plunge = {
  start(speed: number, rest: number): void;
  move(time: number, rest: number): void;
  show(dt: number, time: number, clock: number): number;
  reset(): void;
};

type Faller = {
  readonly racer: Racer;
  readonly hips: THREE.Vector3;
  readonly facing: THREE.Quaternion;
  readonly chair: THREE.Vector3;
};

const want = new THREE.Vector3();
const turned = new THREE.Quaternion();
const spin = new THREE.Euler();
const hub = new THREE.Vector3();

export function createPlunge(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  roof: RaceRoof,
  racers: readonly Racer[],
): Plunge {
  const me = racers[0];
  const fallers: readonly Faller[] = racers.slice(0, 2).map((racer) => ({
    racer,
    hips: new THREE.Vector3(),
    facing: new THREE.Quaternion(),
    chair: new THREE.Vector3(),
  }));
  const center = new THREE.Vector3();
  const from = new THREE.Vector3();
  const state = { p: 0, land: 0 };
  return {
    start(speed, rest) {
      if (!me) return;
      from.set(me.x, 0, me.z);
      const run = Math.min(FARTHEST, (speed * rest) / 4);
      state.land = roof.put(Math.max(-FINISH - 46, me.z - run));
      for (const { racer, hips, facing, chair } of fallers) {
        const { rider, root } = racer.chair;
        racer.chair.roll(racer.dist, 0, 0.6, 0);
        root.position.set(racer.x, 0, racer.z);
        root.updateMatrixWorld(true);
        chair.set(racer.x - me.x, HUB, racer.z - me.z);
        if (!rider) continue;
        scene.attach(rider.root);
        rider.root.getWorldQuaternion(facing);
        rider.bone("root").getWorldPosition(hips).sub(from);
      }
    },
    move(time, rest) {
      if (!me) return;
      const p = time / (time + Math.max(0, rest));
      state.p = Math.max(state.p, p);
      center.set(
        from.x * (1 - settle(p / 0.6)),
        DROP * p ** PACE,
        from.z + (state.land - from.z) * (1 - (1 - p) ** 4),
      );
      Object.assign(me, { x: center.x, y: center.y, z: center.z });
    },
    show(dt, time, clock) {
      const { p } = state;
      const left = 1 - p;
      const into = settle(time / 0.7);
      const spread = settle((p - 0.78) / 0.22);
      fallers.forEach(({ racer, hips, facing, chair }, i) => {
        const { rider, root } = racer.chair;
        const side = i === 0 ? -1 : 1;
        const land = IMPACT.bodies[i] ?? 0;
        want.set(
          side * 0.72 + (land - side * 0.72) * spread + 0.15 * left * Math.sin(time * 1.7 + i),
          0.45 * left * Math.sin(time * 2.1 + i * 2.4),
          0.35 * left * Math.cos(time * 1.6 + i * 2),
        );
        hub.lerpVectors(hips, want, into).add(center);
        turned.copy(facing).slerp(layOut(i, left, facing.clone()), into);
        if (rider) {
          rider.root.visible = time > 0.16 || i > 0;
          flail(rider, rider.root, hub, turned, clock + i * 0.9);
          if (i > 0) speak(rider, 0.8 + 0.2 * Math.sin(clock * 13), 0.5, 0);
        }
        const end = IMPACT.chairs[i] ?? { x: 0, z: 0 };
        want.set(
          side * 1.3 + (end.x - side * 1.3) * spread,
          HUB * p + left * (0.9 * Math.sin(time * 1.3 + i * 3) - 0.5),
          -1.5 + (end.z + 1.5) * spread,
        );
        hub.lerpVectors(chair, want, into).add(center);
        root.quaternion.slerp(turned.setFromEuler(chairTurn(i, left, spin)), into);
        root.position.copy(hub).sub(want.set(0, HUB, 0).applyQuaternion(root.quaternion));
      });
      duskAt(scene, settle((p - 0.3) / 0.45));
      roof.update(dt, clock, center);
      chaseEye(camera, hub.copy(center).setY(center.y + SEATED * left), time, p);
      return p;
    },
    reset() {
      state.p = 0;
      duskAt(scene, 0);
      for (const { racer } of fallers) {
        const { rider, root, hips } = racer.chair;
        if (!rider) continue;
        root.add(rider.root);
        rider.rest();
        rider.bone("root").position.copy(hips);
        rider.root.rotation.set(0, Math.PI, 0);
        rider.root.visible = racer !== me;
      }
    },
  };
}
