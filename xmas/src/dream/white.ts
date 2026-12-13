import * as THREE from "three";
import { indices } from "../core/range";
import { atlasTexture } from "./decals";
import { HALO } from "./fir-lights";
import { toward } from "./glsl";
import type { Pt } from "./ink";
import { tooth } from "./pen";
import { pick } from "./pick";
import type { Solid } from "./solids";
import { makeFilm } from "./tv-film";
import { BULB, hangBulb } from "./white-bulb";
import { hangDoor } from "./white-door";
import { RED, SIZE, stickPlay } from "./white-play";
import { D, DOOR, HIGH, SKETCH, TV, W } from "./white-size";
import { pinSketch } from "./white-sketch";
import { buildTv } from "./white-tv";
import { raiseWalls } from "./white-walls";

export function makeWhiteRoom() {
  const group = new THREE.Group();
  const u = {
    uInk: { value: 1 },
    uShape: { value: 1 },
    uGold: { value: 0 },
    uScreen: { value: new THREE.Vector4(0, 1.2, D - 1, 0) },
    uTone: { value: new THREE.Color("#ffc48a") },
    uBright: { value: 1 },
    uBulb: { value: new THREE.Vector3(0, HIGH - 0.8, D / 2) },
    uHook: { value: new THREE.Vector3(0, 1, 0) },
  };
  const light = `uniform float uInk,uShape,uGold,uBright; uniform vec4 uScreen; uniform vec3 uTone; ${BULB}
   float nook(vec3 p){ float x=${W.toFixed(2)}-abs(p.x),z=min(abs(p.z)+.25*step(p.z,0.),${D.toFixed(2)}-p.z),y=min(p.y,${HIGH.toFixed(2)}-p.y); vec3 d=vec3(x,y,z); vec3 a=1.-.26*exp(-d*5.)-.16*exp(-d*1.6); float s=min(min(a.x,a.y),a.z); return a.x*a.y*a.z/max(s,.01); }
   vec3 lamp(vec3 p,vec3 n){ vec3 d=uScreen.xyz-p; float l=dot(d,d); return uTone*uScreen.w*(.4+.6*max(0.,dot(n,d)/sqrt(l)))*1.25/(1.+l*.75); }
   vec3 lightAt(vec3 p,vec3 n){ return vec3(.93,.935,.94)*uBright*mix(vec3(1.,.62,.40),vec3(1.),smoothstep(.1,.75,uBright))*mix(vec3(1.),nook(p)*(.93+.07*n.y)*bulb(p,n),uShape)+carried(p,n)*(1.25-.7*uBright)+lamp(p,n); }`;
  const BLANK = raiseWalls(u, light, group);

  const sway = hangBulb(BLANK, u, group);

  const door = hangDoor(BLANK, u, light, group);

  const su = pinSketch(u, light, group);

  const { iu, PLAY, ig, inkTex, play } = stickPlay(u, light, group);
  const tv = buildTv(u, light, group);
  const film = makeFilm();
  const pen2: { last: Pt | null; length: number } = { last: null, length: 0 };
  const solids: Solid[] = [
    { box: [-40, -0.45, -DOOR, 0] },
    { box: [DOOR, -0.45, 40, 0] },
    { box: [-W - 1, 0, -W, D] },
    { box: [W, 0, W + 1, D] },
    { box: [-W - 1, D, W + 1, D + 1] },
  ];
  const state = { bright: 1, open: 0, swing: 0, emerge: 0, press: 0, gold: 0, night: 0, lean: 0 };
  return {
    group,
    u,
    su,
    iu,
    solids,
    tv,
    film,
    state,
    PLAY,
    sketchAt: (i: number): THREE.Vector3 => {
      const v = pick(su.uPlaced.value, i);
      return new THREE.Vector3(-(v.x - 0.5) * SKETCH.w, v.y * SKETCH.h + 0.02, D - 0.05);
    },
    inkLength: (): number => pen2.length,

    draw(x: number, y: number): void {
      if (!ig) return;
      const px: Pt = [320 - (x / SIZE) * 640, 320 - (y / SIZE) * 640];
      const from = pen2.last ?? px;
      const d = Math.hypot(px[0] - from[0], px[1] - from[1]);
      if (pen2.last && d < 3) return;
      ig.lineCap = "round";
      ig.strokeStyle = RED;
      for (const i of indices(0, 4)) {
        ig.globalAlpha = 0.5;
        ig.lineWidth = 15 - i * 3;
        const j = (): number => (Math.random() - 0.5) * 7;
        ig.beginPath();
        ig.moveTo(from[0] + j(), from[1] + j());
        ig.lineTo(px[0] + j(), px[1] + j());
        ig.stroke();
      }
      ig.globalAlpha = 1;
      tooth(
        ig,
        Math.min(from[0], px[0]) - 12,
        Math.min(from[1], px[1]) - 12,
        Math.abs(from[0] - px[0]) + 24,
        Math.abs(from[1] - px[1]) + 24,
        0.12,
      );
      inkTex.needsUpdate = true;
      pen2.length += d / 640;
      pen2.last = px;
    },
    lift(): void {
      pen2.last = null;
    },
    update(dt: number, t: number, player: THREE.Vector3): void {
      sway(dt, t, player);
      state.swing = toward(state.swing, state.open, 1.5, dt);
      door.rotation.y = state.swing * 1.53;
      u.uGold.value = state.gold;
      u.uBright.value = toward(u.uBright.value, state.bright, 0.7, dt);
      tv.emerge(state.emerge);
      su.uFade.value = state.emerge > 0 ? Math.min(1, state.emerge * 4) : 0;
      play.position.z = state.emerge > 0 ? tv.front() - 0.012 : PLAY.z;
      play.scale.setScalar(1 - 0.07 * state.press);
    },
    solidsWithTv: (): Solid[] =>
      state.emerge > 0.2
        ? [...solids, { box: [-TV.wide / 2, tv.front(), TV.wide / 2, D + 1] }]
        : solids,
    halo: HALO,
    atlas: atlasTexture,
  };
}
