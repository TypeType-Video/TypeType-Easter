import * as THREE from "three";
import { indices } from "../core/range";
import { T } from "./feast-ink";
import { HALO } from "./fir-lights";
import { G } from "./glsl";
import { pick, shaderOf } from "./pick";

export function hangGarland(
  u: { uShut: { value: number }; uBeat: { value: number } },
  instanced: (n: number, data: Record<string, [number[], number]>) => THREE.InstancedBufferGeometry,
  flames: THREE.Vector4[],
  group: THREE.Group,
  fire: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial, THREE.Object3DEventMap>,
) {
  const bulbs: number[] = [];
  const inks: number[] = [];
  const wires: THREE.BufferGeometry[] = [];
  const tints = ["#ff5a4e", "#ffc94d", "#5fb4ff", "#ff8fc0", "#7fdc86"].map(
    (c) => new THREE.Color(c),
  );
  for (const k of indices(0, 9)) {
    const z = 16 - k * 13.5;
    const hang = 30 + 5 * Math.sin(k * 2.1);
    const c = new THREE.CatmullRomCurve3(
      [-64, -38, -13, 13, 38, 64].map(
        (x, i) =>
          new THREE.Vector3(
            x,
            pick([96, 70, hang + 4, hang, 71, 96], i),
            z + Math.sin(i * 1.7 + k) * 5,
          ),
      ),
    );
    for (const i of indices(1, 30)) {
      const v = c.getPointAt(i / 30);
      bulbs.push(v.x, v.y - 1.1, v.z, 1.5);
      inks.push(...pick(tints, (i + k * 2) % 5).toArray());
    }
    wires.push(new THREE.TubeGeometry(c, 90, 0.16, 6));
  }
  const n = bulbs.length / 4;
  const dots = new THREE.InstancedBufferGeometry();
  const pear = new THREE.SphereGeometry(0.95, 16, 12);
  pear.scale(1, 1.35, 1);
  dots.index = pear.index;
  for (const k of ["position", "normal"]) dots.setAttribute(k, pear.getAttribute(k));
  const at = new THREE.InstancedBufferAttribute(new Float32Array(bulbs), 4);
  const tint = new THREE.InstancedBufferAttribute(new Float32Array(inks), 3);
  dots.setAttribute("aAt", at);
  dots.setAttribute("aInk", tint);
  dots.instanceCount = n;
  const swing =
    "vec3 swing(vec3 p){ p.y+=sin(uTime*.5+p.x*.06+p.z*.4)*.5; p.z+=sin(uTime*.37+p.z)*.9*smoothstep(64.,10.,abs(p.x)); return p; }";
  const lampU = { ...G, ...T, ...u, uMap: { value: HALO } };
  const dot = new THREE.Mesh(
    dots,
    new THREE.ShaderMaterial({
      uniforms: lampU,
      vertexShader: `attribute vec4 aAt; attribute vec3 aInk; uniform float uTime; varying vec3 vC; varying float vF; ${swing} void main(){ vC=aInk; vec4 w=modelMatrix*vec4(swing(aAt.xyz)+position,1.); vF=dot(normalize(mat3(modelMatrix)*normal),normalize(cameraPosition-w.xyz)); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader:
        "varying vec3 vC; varying float vF; uniform float uBlank; uniform vec3 uPaper; void main(){ vec3 c=mix(vC*.50,mix(vC,vec3(1.),.30),smoothstep(.15,.8,vF)); gl_FragColor=vec4(mix(c,uPaper,smoothstep(.35,.85,uBlank)),1.);\n#include <colorspace_fragment>\n}",
    }),
  );
  const haloGeo = instanced(n, {});
  haloGeo.setAttribute("aAt", at);
  haloGeo.setAttribute("aInk", tint);
  const halo = new THREE.Mesh(
    haloGeo,
    new THREE.ShaderMaterial({
      uniforms: lampU,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 aAt; attribute vec3 aInk; uniform float uTime; varying vec3 vC; varying vec2 vUv; varying float vB; ${swing} void main(){ vC=aInk; vUv=uv; vB=.8+.2*sin(uTime*1.3+aAt.x*.9+aAt.z*2.); vec4 v=viewMatrix*(modelMatrix*vec4(swing(aAt.xyz),1.)); v.xy+=position.xy*7.5; gl_Position=projectionMatrix*v; }`,
      fragmentShader:
        "varying vec3 vC; varying vec2 vUv; varying float vB; uniform sampler2D uMap; uniform float uBlank,uBeat; void main(){ gl_FragColor=vec4(vC*texture2D(uMap,vUv).a*.30*(vB+.25*uBeat)*(1.-smoothstep(.2,.7,uBlank)),1.);\n#include <colorspace_fragment>\n}",
    }),
  );
  const glowGeo = instanced(flames.length, {
    aAt: [flames.flatMap((f) => [f.x, f.y, f.z, f.w]), 4],
    aInk: [flames.flatMap(() => [1, 0.62, 0.25]), 3],
  });
  const glowMat = shaderOf(halo).clone();
  glowMat.uniforms = lampU;
  glowMat.vertexShader = glowMat.vertexShader
    .replace("swing(aAt.xyz)", "aAt.xyz")
    .replace("position.xy*7.5", "position.xy*aAt.w*(8.5+.4*sin(uTime*7.+aAt.x))");
  const glow = new THREE.Mesh(glowGeo, glowMat);
  for (const o of [dot, halo, glow]) {
    o.frustumCulled = false;
    group.add(o);
  }
  halo.renderOrder = 6;
  glow.renderOrder = 6;
  group.add(fire);
  const wireMat = new THREE.ShaderMaterial({
    uniforms: lampU,
    vertexShader: `uniform float uTime; ${swing} void main(){ gl_Position=projectionMatrix*viewMatrix*(modelMatrix*vec4(swing(position),1.)); }`,
    fragmentShader:
      "uniform float uBlank; uniform vec3 uPaper; void main(){ gl_FragColor=vec4(mix(vec3(.03,.07,.03),uPaper,smoothstep(.3,.8,uBlank)),1.);\n#include <colorspace_fragment>\n}",
  });
  for (const w of wires) {
    const o = new THREE.Mesh(w, wireMat);
    o.frustumCulled = false;
    group.add(o);
  }
}
