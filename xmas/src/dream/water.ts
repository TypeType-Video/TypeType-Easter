import * as THREE from "three";
import { ramp, toward } from "./glsl";
import { blowBubbles, riseBubbles } from "./water-bubbles";
import { makeLens } from "./water-lens";
import { makeRipples, stirWater } from "./water-ripples";
import { type Bubble, N, SIZE } from "./water-size";

export function makeWater(
  renderer: THREE.WebGLRenderer,
  shared: {
    uRip: { value: THREE.Texture | null };
    uRipAt: { value: THREE.Vector3 };
    uGrab: { value: THREE.Texture | null };
    uRes: { value: THREE.Vector2 };
    uW: { value: number };
  },
  level: (x: number, z: number) => number,
) {
  const { quad, st, last, wu, centre, pair, sim, cam } = makeRipples(renderer);

  const grab = { t: new THREE.FramebufferTexture(4, 4), w: 0, h: 0 };
  const px = new THREE.Vector2();
  const take = (): void => {
    renderer.getDrawingBufferSize(px);
    if (grab.w !== px.x || grab.h !== px.y) {
      grab.t.dispose();
      grab.t = new THREE.FramebufferTexture(px.x, px.y);
      grab.t.minFilter = THREE.LinearFilter;
      grab.t.magFilter = THREE.LinearFilter;
      grab.w = px.x;
      grab.h = px.y;
    }
    renderer.state.activeTexture(renderer.getContext().TEXTURE0);
    renderer.copyFramebufferToTexture(grab.t);
    shared.uGrab.value = grab.t;
    shared.uRes.value.copy(px);
    lu.uScene.value = grab.t;
  };

  const { lu, lens } = makeLens(shared, quad);

  const {
    bubbles,
    breathe,
    MAX,
    list,
    M,
  }: {
    bubbles: THREE.InstancedMesh<
      THREE.SphereGeometry,
      THREE.ShaderMaterial,
      THREE.Object3DEventMap
    >;
    breathe: (at: THREE.Vector3, n: number, spread: number, big: number) => void;
    MAX: number;
    list: Bubble[];
    M: THREE.Matrix4;
  } = blowBubbles(shared, st);
  const hits: { x: number; z: number; r: number; w: number }[] = [];
  return {
    bubbles,
    state: st,
    take,
    breathe,

    poke(x: number, z: number, r: number, w: number): void {
      if (hits.length < 4) hits.push({ x, z, r, w });
    },

    update(
      dt: number,
      eye: THREE.Vector3,
      feet: THREE.Vector3,
      near: boolean,
      hall: boolean,
    ): { plunge: boolean; gush: boolean; drip: number; breath: boolean } {
      const out = { plunge: false, gush: false, drip: 0, breath: false };
      const W = level(eye.x, eye.z);
      const cell = SIZE / N;
      st.crossed += dt;
      st.speed = toward(st.speed, Math.min(5, feet.distanceTo(last) / Math.max(dt, 0.001)), 8, dt);
      stirWater(
        near,
        feet,
        cell,
        wu,
        centre,
        W,
        last,
        dt,
        hits,
        hall,
        st,
        out,
        renderer,
        pair,
        sim,
        cam,
        shared,
      );
      last.copy(feet);
      const under = near && eye.y < W;
      if (under !== st.was) {
        st.crossed = 0;
        st.stir = 1;
        if (under) {
          out.plunge = true;
          breathe(new THREE.Vector3(eye.x, eye.y - 0.35, eye.z), 46, 0.9, 0.034);
          st.breath = 4.5;
        } else if (near) {
          out.gush = true;
          st.wet = 1;
        }
        st.was = under;
      }
      st.stir = toward(st.stir, 0, 1.6, dt);
      st.wet = under ? 0 : Math.max(0, st.wet - dt / 5);
      if (under) {
        st.breath -= dt;
        if (st.breath < 0) {
          st.breath = 3.6 + Math.random() * 2;
          out.breath = true;
          breathe(
            new THREE.Vector3(eye.x + (Math.random() - 0.5) * 0.3, eye.y - 0.42, eye.z).add(
              new THREE.Vector3(Math.sin(st.breath * 9) * 0.35, 0, -0.35),
            ),
            9 + Math.floor(Math.random() * 7),
            0.2,
            0.022,
          );
        }
      }
      const live = { any: false };
      riseBubbles(MAX, list, live, dt, W, hits, bubbles, M);
      bubbles.visible = live.any;
      bubbles.instanceMatrix.needsUpdate = true;
      return out;
    },

    draw(camera: THREE.PerspectiveCamera, near: boolean): void {
      const here = level(camera.position.x, camera.position.z);
      const gap = camera.position.y - here;
      lu.uW.value = here;
      if (!near || (gap > 0.55 && st.wet < 0.003)) return;
      take();
      lu.uInv.value
        .copy(camera.projectionMatrix)
        .premultiply(new THREE.Matrix4())
        .invert()
        .premultiply(camera.matrixWorld);
      lu.uEye.value.copy(camera.position);
      lu.uWet.value = gap > 0 ? st.wet : 0;
      lu.uStir.value = st.stir;
      lu.uAspect.value = camera.aspect;
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      renderer.render(lens, cam);
      renderer.autoClear = auto;
    },
    dry(): void {
      st.wet = 0;
      st.was = false;
    },
    ramp,
  };
}
