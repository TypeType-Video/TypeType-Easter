import type RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { bulbShape } from "./bulb-shape";
import { buildLamp, type Hook, type Lamp, RADIUS } from "./lamp";
import { createPendulum } from "./pendulum";

const REACH = 1.08;
const AIM = 0.93;
const CONTACT = 0.15;
const COMBO = 1.4;
const SOFTEST = 0.65;
const STEP_UP = 0.15;
const FLICKER = 0.28;
const ALIVE = 0.02;
const AWAY = 9;

export type LampSound = "glass" | "cord" | "knock";
export type Hear = (name: LampSound, level: number, at: THREE.Vector3) => void;

export type Lamps = {
  hang(hook: Hook): void;
  bind(world: RAPIER.World): void;
  strike(camera: THREE.Camera): THREE.Vector3 | null;
  update(dt: number, eye: THREE.Vector3, hear: Hear): void;
};

export function createLamps(scene: THREE.Object3D, iron: THREE.Material): Lamps {
  const shape = bulbShape();
  const lamps: Lamp[] = [];
  const towards = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const hand: { lamp: Lamp | null; wait: number; along: THREE.Vector3 } = {
    lamp: null,
    wait: 0,
    along: new THREE.Vector3(),
  };

  function land(lamp: Lamp, hear: Hear): void {
    lamp.pendulum?.push(hand.along, Math.min(1.1, SOFTEST + STEP_UP * lamp.combo));
    hear("glass", 0.5 + 0.12 * lamp.combo, lamp.bulb);
    if (lamp.combo >= 2) lamp.flicker = FLICKER;
    lamp.combo += 1;
    lamp.struck = COMBO;
  }

  function ring(lamp: Lamp, hear: Hear): void {
    const knock = lamp.pendulum?.knock();
    if (!knock) return;
    const level = Math.min(1, knock.speed / 2.5);
    if (knock.hard) hear("knock", 0.7 * level, lamp.bulb);
    hear("glass", (knock.hard ? 0.5 : 0.3) * level, lamp.bulb);
    if (knock.hard && knock.speed > 2.1) lamp.flicker = FLICKER;
  }

  function sway(lamp: Lamp, dt: number, hear: Hear, near: boolean): void {
    if (!lamp.pendulum) return;
    lamp.pendulum.hold();
    const { x, y, z, w } = lamp.pendulum.turn;
    lamp.swing.quaternion.set(x, y, z, w);
    lamp.swing.updateMatrixWorld();
    const held = lamp.bulb.y;
    lamp.light.getWorldPosition(lamp.bulb);
    const lean = Math.hypot(lamp.bulb.x - lamp.at.x, lamp.bulb.z - lamp.at.z) / lamp.length;
    if (lamp.leaning > 0.3 && held > lamp.bulb.y && lean < lamp.leaning)
      hear("cord", 0.16 * Math.min(1, lamp.leaning), lamp.bulb);
    lamp.leaning = held > lamp.bulb.y ? 0 : lean;
    lamp.struck -= dt;
    if (lamp.struck < 0) lamp.combo = 0;
    lamp.flicker = Math.max(0, lamp.flicker - dt);
    const lit = 1 - 0.6 * Math.sin((Math.PI * lamp.flicker) / FLICKER) ** 2;
    lamp.look.lit.value = lit;
    lamp.look.hot.color.setRGB(5, 3.2, 1.3).multiplyScalar(lit);
    lamp.look.glow.opacity = lit;
    lamp.light.intensity = lamp.power * lit;
    if (lamp.light.castShadow && near && lamp.pendulum.speed() > ALIVE)
      lamp.light.shadow.needsUpdate = true;
  }

  return {
    hang(hook) {
      lamps.push(buildLamp(scene, shape, hook, iron));
    },
    bind(world) {
      for (const lamp of lamps) lamp.pendulum = createPendulum(world, lamp.at, lamp.length, RADIUS);
    },
    strike(camera) {
      camera.getWorldDirection(forward);
      const lamp = lamps.find(({ bulb }) => {
        towards.copy(bulb).sub(camera.position);
        return towards.length() < REACH && towards.normalize().dot(forward) > AIM;
      });
      if (!lamp) return null;
      hand.lamp = lamp;
      hand.wait = CONTACT;
      hand.along.copy(forward).setY(0).normalize().setY(0.15).normalize();
      return lamp.bulb;
    },
    update(dt, eye, hear) {
      if (hand.lamp) {
        hand.wait -= dt;
        if (hand.wait <= 0) {
          land(hand.lamp, hear);
          hand.lamp = null;
        }
      }
      for (const lamp of lamps) {
        ring(lamp, hear);
        sway(lamp, dt, hear, lamp.bulb.distanceTo(eye) < AWAY);
      }
    },
  };
}
