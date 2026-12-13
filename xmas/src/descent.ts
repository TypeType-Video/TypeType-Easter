import * as THREE from "three";
import { clamp, mix, smooth } from "./core/ease";
import { headlamp } from "./mine-props";
import { DOOR_Z, floorY, type Path, rampY } from "./path";

const STAND = 1.65;
const CRAWL = 0.42;
const SQUEEZED = 0.17;
const SHARE = 0.64;
const CLEARANCE = 0.24;
const LOW = 1;
const HIGH = 1.6;
const REACH = 0.55;
const DARK_OVER = 12;
const HALL_FOG = 0.0062;
const MINE_FOG = 0.085;
const MINE_FOG_COLOR = new THREE.Color(0.012, 0.011, 0.01);
const LAMP = 11;
const NARROW = 0.72;
const ORGAN_LAMP = 2.3;
const ORGAN_WIDE = 1.05;
const BROW = new THREE.Vector3(0.02, 0.07, -0.02);

const SAMPLES = walkSamples();

function walkSamples(): number[] {
  const out: number[] = [];
  for (const at = { s: -REACH }; at.s <= REACH; at.s += 0.05) out.push(at.s);
  return out;
}

export type Space = {
  ground(z: number): number;
  overhead(z: number): number;
  tread?(z: number): number;
  lean?: number;
  share?: number;
};

type Frame = { y: number; eye: number; depth: number; tight: number; exposure: number };

function restIn(space: Space, z: number, wanted: number): number {
  const room = SAMPLES.reduce(
    (low, s) =>
      Math.min(low, space.overhead(z + s) - space.ground(z + s) + Math.abs(s) * (space.lean ?? 0)),
    Number.POSITIVE_INFINITY,
  );
  const upright = space.share === undefined ? smooth(clamp((room - LOW) / (HIGH - LOW), 0, 1)) : 0;
  const bent = room * (space.share ?? SHARE);
  const fit = bent + (room - CLEARANCE - bent) * upright;
  return clamp(Math.min(wanted, fit), Math.min(CRAWL, wanted, Math.max(SQUEEZED, fit)), STAND);
}

export type Descent = {
  restIn(space: Space, z: number, wanted: number): number;
  floor(z: number): number;
  enter(next: Space, z: number, eyeTo: number): void;
  dim(keep: number): void;
  hand(over: number): void;
  update(z: number, wanted: number, exposure: number, dt: number, falling?: number): Frame;
};

export function createDescent(scene: THREE.Scene, camera: THREE.Camera, path: Path): Descent {
  const fog = scene.fog instanceof THREE.FogExp2 ? scene.fog : null;
  const hallFogColor = fog ? fog.color.clone() : new THREE.Color(1, 1, 1);
  const sky = scene.background instanceof THREE.Color ? scene.background : null;
  const hallSky = sky ? sky.clone() : null;
  const lamp = headlamp(camera);
  const live: { ground: number; eye: number; worn: boolean; space: Space } = {
    ground: 0,
    eye: 1.3,
    worn: false,
    space: { ground: rampY, overhead: path.overhead, tread: floorY },
  };

  return {
    restIn,
    floor(z) {
      return (live.space.tread ?? live.space.ground)(z);
    },
    enter(next, z, eyeTo) {
      live.space = next;
      live.ground = next.ground(z);
      live.eye = eyeTo;
      live.worn = true;
    },
    dim(keep) {
      lamp.intensity *= keep;
    },
    hand(over) {
      lamp.intensity = mix(lamp.intensity, ORGAN_LAMP, over);
      lamp.angle = mix(NARROW, ORGAN_WIDE, over);
    },
    update(z, wanted, exposure, dt, falling) {
      const depth = smooth(clamp((DOOR_Z - z) / DARK_OVER, 0, 1));
      const target = live.space.ground(z);
      live.ground = falling ?? live.ground + (target - live.ground) * (1 - Math.exp(-14 * dt));
      const goal = falling === undefined ? restIn(live.space, z, wanted) : wanted;
      live.eye =
        falling === undefined
          ? live.eye + (goal - live.eye) * (1 - Math.exp(-(goal < live.eye ? 9 : 2.2) * dt))
          : goal;
      if (live.worn || falling !== undefined) lamp.position.lerp(BROW, 1 - Math.exp(-2.5 * dt));
      const tight = clamp((STAND - live.eye) / (STAND - CRAWL), 0, 1);
      if (fog) {
        fog.density = HALL_FOG + (MINE_FOG - HALL_FOG) * depth;
        fog.color.copy(hallFogColor).lerp(MINE_FOG_COLOR, smooth(clamp(depth * 1.3, 0, 1)));
      }
      if (sky && hallSky) sky.copy(hallSky).lerp(MINE_FOG_COLOR, smooth(clamp(depth * 1.3, 0, 1)));
      const lit = smooth(clamp((depth - 0.08) / 0.3, 0, 1));
      lamp.intensity = LAMP * lit * (1 - 0.04 * Math.random() * lit);
      return {
        y: live.ground,
        eye: live.eye,
        depth,
        tight,
        exposure: exposure + (1.0 - exposure) * depth,
      };
    },
  };
}
