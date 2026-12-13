import * as THREE from "three";
import { type Dream, hang } from "./dream";
import { MOUTH } from "./feast-size";
import { G, ramp } from "./glsl";
import { frame } from "./tube-size";
import { pathAt } from "./valley-size";
import { GLASS } from "./white-size";
import { W } from "./world";

const HIGH = 576;
const DAY = 165;

type Air = readonly [number, number, number, number];
type Reel = {
  readonly glow: string;
  readonly from: "upper" | "feast";
  aim(d: Dream, k: number, cam: THREE.PerspectiveCamera): void;
};

const look = new THREE.Vector3();
const size = new THREE.Vector2();

function breathe(d: Dream, [r, g, b, thick]: Air): void {
  d.fog.color.setRGB(r, g, b);
  d.fog.density = thick;
  G.uFogC.value.copy(d.fog.color);
  G.uFogD.value = thick;
}

function dawn(d: Dream, day: number, reach: number): void {
  const L = ramp(18, 110, day);
  W.uDayR.value = day;
  W.uReach.value = reach;
  W.uL.value = L;
  W.uTint.value.set(1, 0.8 + 0.2 * L, 0.6 + 0.4 * L);
  breathe(d, [0.8 * L, 0.9 * L, 0.96 * L, 0.012 - 0.006 * L]);
}

function paper(d: Dream): void {
  W.uDayR.value = 1e4;
  W.uReach.value = 1e4;
  W.uL.value = 1;
  W.uTint.value.set(1, 1, 1);
  breathe(d, [0.93, 0.925, 0.9, 0.0125]);
}

function table(d: Dream, time: number): void {
  W.uL.value = 0.9;
  W.uTint.value.set(1, 0.87, 0.7);
  breathe(d, [0.3, 0.13, 0.2, 0.0052]);
  Object.assign(d.feast.state, { far: MOUTH, shut: 1, spilt: -1, time });
}

const REELS: readonly Reel[] = [
  {
    glow: "#ffc27a",
    from: "upper",
    aim(d, k, cam) {
      dawn(d, 4 + 150 * k * k, 8 + 90 * k);
      cam.position.set(0.4, 1.5, -2.5 - 4 * k);
      cam.lookAt(-0.6, 1.35, -18);
    },
  },
  {
    glow: "#a9d4ff",
    from: "upper",
    aim(d, k, cam) {
      const z = -44 - 13 * k;
      dawn(d, DAY, 220);
      cam.position.set(pathAt(z), 2.5 - 0.7 * k, z);
      cam.lookAt(pathAt(z - 14), 2.1, z - 16);
    },
  },
  {
    glow: "#ffe3b8",
    from: "upper",
    aim(d, k, cam) {
      const here = frame(14 + 12 * k, 0);
      const there = frame(27 + 12 * k, 0);
      paper(d);
      cam.up.copy(here.up);
      cam.position.copy(here.pos).addScaledVector(here.up, 1.6);
      cam.lookAt(look.copy(there.pos).addScaledVector(there.up, 1.5));
    },
  },
  {
    glow: "#ff9f5c",
    from: "feast",
    aim(d, k, cam) {
      table(d, 2 + k * 3.7);
      cam.position.set(0, 9 + 4 * k, 9 - 10 * k);
      cam.lookAt(0, 12, -40);
    },
  },
  {
    glow: "#ffb469",
    from: "feast",
    aim(d, k, cam) {
      table(d, 5.2 + k * 3.7);
      cam.position.set(22 - 8 * k, 46 - k, 27 - 7 * k);
      cam.lookAt(-32, 37, -14);
    },
  },
];

type Film = {
  glowOf(i: number): string;
  shoot(d: Dream, i: number, k: number, dt: number): THREE.Texture | null;
};

export function makeFilm(): Film {
  const cam = new THREE.PerspectiveCamera(58, GLASS.w / GLASS.h, 0.05, 260);
  const shot = { texture: new THREE.FramebufferTexture(4, 4), w: 4, h: 4 };
  const lit = { at: [0, 0, 0, 0] };
  const fit = (renderer: THREE.WebGLRenderer): void => {
    renderer.getDrawingBufferSize(size);
    const h = Math.min(HIGH, size.y);
    const w = Math.min(Math.round((h * GLASS.w) / GLASS.h), size.x);
    if (shot.w === w && shot.h === h) return;
    shot.texture.dispose();
    shot.texture = new THREE.FramebufferTexture(w, h);
    shot.texture.minFilter = THREE.LinearFilter;
    shot.texture.magFilter = THREE.LinearFilter;
    Object.assign(shot, { w, h });
  };
  const stage = (d: Dream, from: Reel["from"]): void => {
    const above = from === "upper";
    d.white.group.visible = false;
    d.nursery.group.visible = above;
    d.pool.group.visible = false;
    d.haul.group.visible = false;
    d.drain.well.visible = false;
    d.tube.group.visible = above;
    d.tube.seenFromField(false);
    d.tube.field.group.visible = false;
    d.feast.group.visible = !above;
    d.feast.cap.visible = false;
    d.rig.shade(above);
    for (const o of d.orbs) o.m.visible = false;
  };
  return {
    glowOf: (i) => REELS[i]?.glow ?? "#ffd9a8",
    shoot(d, i, k, dt) {
      const reel = REELS[i];
      if (!reel) return null;
      const { renderer, scene, feast, nursery, rig, still } = d;
      fit(renderer);
      stage(d, reel.from);
      cam.up.set(0, 1, 0);
      reel.aim(d, k, cam);
      if (reel.from === "feast") {
        hang(feast.group, still);
        feast.update(dt, cam.position, null, 1);
      } else {
        nursery.sky.mesh.position.set(cam.position.x, 0, cam.position.z);
        rig.shine({ ...d.live, mode: "nursery" }, 1, cam.position);
      }
      G.uCarry.value.forEach((v, n) => {
        lit.at[n] = v.w;
        v.w = 0;
      });
      const ratio = renderer.getPixelRatio();
      renderer.setViewport(0, 0, shot.w / ratio, shot.h / ratio);
      renderer.render(scene, cam);
      renderer.state.activeTexture(renderer.getContext().TEXTURE0);
      renderer.copyFramebufferToTexture(shot.texture);
      renderer.setViewport(0, 0, size.x / ratio, size.y / ratio);
      G.uCarry.value.forEach((v, n) => {
        v.w = lit.at[n] ?? 0;
      });
      for (const o of d.orbs) o.m.visible = true;
      rig.end();
      return shot.texture;
    },
  };
}
