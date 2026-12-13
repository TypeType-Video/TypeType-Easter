import * as THREE from "three";
import { indices } from "../core/range";
import { layBed } from "./blood-bed";
import { bloodMaterial, DEPTH, FLOW } from "./blood-material";
import { createRippleField } from "./ripple-field";
import type { Vessel } from "./vessel";

const ACROSS = 48;
const CELL = 0.03;
const STEP = 1 / 60;
const TAPER = 1.5;
const TUMBLE = 0.2;

const SIM = `
uniform sampler2D uField;
uniform vec2 uTexel;
uniform vec2 uSpan;
uniform float uCarry;
uniform vec4 uPushA;
uniform vec4 uPushB;
uniform vec4 uDrop;
varying vec2 vUv;
float push(vec4 p) { vec2 d = (vUv - p.xy) * uSpan; return p.z * exp(-dot(d, d) / p.w); }
void main() {
  vec2 from = vUv - vec2(0.0, uCarry);
  vec4 c = texture2D(uField, from);
  float around = 0.25 * (texture2D(uField, from + vec2(uTexel.x, 0.0)).r + texture2D(uField, from - vec2(uTexel.x, 0.0)).r + texture2D(uField, from + vec2(0.0, uTexel.y)).r + texture2D(uField, from - vec2(0.0, uTexel.y)).r);
  float speed = (c.g + (around - c.r) * 1.6) * 0.985;
  float height = (c.r + speed) * 0.996 + push(uPushA) + push(uPushB) + push(uDrop);
  float edge = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
  gl_FragColor = vec4(height * edge, speed * edge, 0.0, 1.0);
}`;

export type Mirror = { readonly map: THREE.IUniform; readonly matrix: THREE.IUniform };

export type BloodStream = {
  readonly mesh: THREE.Mesh;
  prime(): Promise<void>;
  levelAt(z: number): number | null;
  update(dt: number, time: number, near: number, hands: readonly THREE.Vector3[]): void;
};

export function createBloodStream(
  renderer: THREE.WebGLRenderer,
  vessel: Vessel,
  mirror: Mirror,
): BloodStream {
  const length = vessel.start - vessel.end;
  const bed = layBed(vessel, (z) => {
    const ends = Math.min(1, Math.max(0, Math.min(vessel.start - z, z - vessel.end) / TAPER));
    return Math.min(DEPTH, 0.1 * vessel.radius(z)) * ends * ends * (3 - 2 * ends);
  });
  const rows = Math.ceil(length / CELL);
  const live = { owed: 0, stir: 0, seed: 1 };
  const pushes = [new THREE.Vector4(0, 0, 0, 0.004), new THREE.Vector4(0, 0, 0, 0.004)] as const;
  const span = new THREE.Vector2(1, length);
  const drop = new THREE.Vector4(0, 0, 0, 0.002);
  const ripples = createRippleField(ACROSS, rows, SIM, {
    uSpan: { value: span },
    uCarry: { value: (FLOW * STEP) / length },
    uPushA: { value: pushes[0] },
    uPushB: { value: pushes[1] },
    uDrop: { value: drop },
  });

  const shared = {
    uField: ripples.field,
    uTime: { value: 0 },
    uTexel: ripples.texel,
    uMirrorMap: mirror.map,
    uMirror: mirror.matrix,
  };
  const material = bloodMaterial(shared, length);
  const mesh = new THREE.Mesh(bed.geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;

  const last = [new THREE.Vector3(), new THREE.Vector3()] as const;
  const next01 = (): number => {
    live.seed = (live.seed * 16807) % 2147483647;
    return live.seed / 2147483647;
  };
  return {
    mesh,
    prime: () => ripples.prime(renderer),
    levelAt: bed.levelAt,
    update(dt, time, near, hands) {
      shared.uTime.value = time;
      live.owed = Math.min(live.owed + dt, 3 * STEP);
      for (const i of indices(0, pushes.length)) {
        const push = pushes[i];
        const hand = hands[i];
        const before = last[i];
        if (!push) continue;
        push.z = 0;
        if (!hand || !before) continue;
        const moved = before.distanceTo(hand) / Math.max(dt, 1e-3);
        before.copy(hand);
        const level = bed.levelAt(hand.z);
        if (level === null || hand.y > level + 0.02) continue;
        const { s, width } = bed.across(hand.x, hand.z);
        push.set(s, (vessel.start - hand.z) / length, -Math.min(0.006, 0.004 * moved), 0.004);
        span.x = width;
      }
      const target = renderer.getRenderTarget();
      while (live.owed >= STEP) {
        live.owed -= STEP;
        live.stir -= STEP;
        drop.z = 0;
        if (live.stir <= 0) {
          live.stir = TUMBLE * (0.5 + next01());
          const z = near - 0.5 - 4 * next01();
          if (bed.levelAt(z) !== null)
            drop.set(
              0.25 + 0.5 * next01(),
              (vessel.start - z) / length,
              -0.0025 * (0.5 + next01()),
              0.002,
            );
        }
        ripples.step(renderer);
      }
      renderer.setRenderTarget(target);
    },
  };
}
