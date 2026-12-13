import * as THREE from "three";
import { indices } from "../core/range";
import { G, toward } from "./glsl";
import type { Bubble } from "./water-size";

export function riseBubbles(
  MAX: number,
  list: Bubble[],
  live: { any: boolean },
  dt: number,
  W: number,
  hits: { x: number; z: number; r: number; w: number }[],
  bubbles: THREE.InstancedMesh<THREE.SphereGeometry, THREE.ShaderMaterial, THREE.Object3DEventMap>,
  M: THREE.Matrix4,
) {
  for (const i of indices(0, MAX)) {
    const b = list[i];
    if (!b) continue;
    if (b.on) {
      live.any = true;
      b.v = toward(b.v, 0.55 + b.r * 18, 2.2, dt);
      b.p.y += b.v * dt;
      b.r *= 1 + dt * 0.035;
      const t = G.uTime.value * (7 - b.r * 60) + b.k * 7;
      b.p.x += Math.sin(t) * dt * 0.14;
      b.p.z += Math.cos(t * 0.9) * dt * 0.14;
      if (b.p.y > W - b.r) {
        b.on = false;
        hits.push({ x: b.p.x, z: b.p.z, r: 0.1, w: 0.02 });
        if (hits.length > 2) hits.length = 2;
      }
    }
    const sq = 1 + 0.22 * Math.sin(G.uTime.value * 11 + b.k * 5);
    const r = b.on ? b.r : 0;
    bubbles.setMatrixAt(i, M.makeScale(r * sq, r * (2 - sq) * 0.86, r * sq).setPosition(b.p));
  }
}
export function blowBubbles(
  shared: {
    uRip: { value: THREE.Texture | null };
    uRipAt: { value: THREE.Vector3 };
    uGrab: { value: THREE.Texture | null };
    uRes: { value: THREE.Vector2 };
    uW: { value: number };
  },
  st: {
    now: number;
    wet: number;
    was: boolean;
    breath: number;
    drip: number;
    crossed: number;
    speed: number;
    next: number;
    stir: number;
  },
) {
  const MAX = 110;
  const list: Bubble[] = Array.from({ length: MAX }, () => ({
    p: new THREE.Vector3(0, -99, 0),
    v: 0,
    r: 0.01,
    k: Math.random() * 9,
    on: false,
  }));
  const bubbles = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 18, 12),
    new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { ...G, uGrab: shared.uGrab, uRes: shared.uRes },
      vertexShader:
        "varying vec3 vN,vV; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }",
      fragmentShader:
        "varying vec3 vN,vV; uniform sampler2D uGrab; uniform vec2 uRes; void main(){ vec3 n=normalize(vN); float f=1.-max(dot(n,vV),0.); vec3 q=(viewMatrix*vec4(n,0.)).xyz; vec3 b=texture2D(uGrab,clamp(gl_FragCoord.xy/uRes-q.xy*.10*f,.001,.999)).rgb; float rim=smoothstep(.45,1.,f); vec3 c=mix(b*1.04,vec3(.80,.97,1.)*(.55+.6*max(n.y,0.)),rim*.75); c*=1.-.35*smoothstep(.5,.85,f)*step(n.y,.2); c+=pow(max(dot(n,normalize(vec3(-.3,.85,.45))),0.),60.)*.9; gl_FragColor=vec4(c,1.); }",
    }),
    MAX,
  );
  bubbles.frustumCulled = false;
  bubbles.renderOrder = 6;
  bubbles.visible = false;
  const M = new THREE.Matrix4();
  const free = (): Bubble | undefined => {
    for (const _ of indices(0, MAX)) {
      st.next = (st.next + 1) % MAX;
      const b = list[st.next];
      if (b && !b.on) return b;
    }
    return undefined;
  };
  const breathe = (at: THREE.Vector3, n: number, spread: number, big: number): void => {
    for (const _ of indices(0, n)) {
      const b = free();
      if (!b) return;
      b.on = true;
      b.p.set(
        at.x + (Math.random() - 0.5) * spread,
        at.y + (Math.random() - 0.5) * spread * 0.7,
        at.z + (Math.random() - 0.5) * spread,
      );
      b.r = big * (0.25 + 0.75 * Math.random() ** 2.4);
      b.v = 0.15;
    }
  };
  return { bubbles, breathe, MAX, list, M };
}
