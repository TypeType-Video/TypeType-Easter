import * as THREE from "three";

const MAX = 900;

export function createPuffs() {
  const q = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = q.index;
  g.setAttribute("position", q.getAttribute("position"));
  const at = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  const how = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  at.setUsage(THREE.DynamicDrawUsage);
  how.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute("aAt", at);
  g.setAttribute("aHow", how);
  const u = {
    uLight: { value: new THREE.Vector3() },
    uCold: { value: new THREE.Vector3(0.5, 0.7, 1.3) },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 aAt, aHow; varying vec2 vC; varying vec4 vH; varying float vD; void main() { vC = position.xy * 2.0; vH = aHow; vec4 p = viewMatrix * vec4(aAt.xyz, 1.0); float s = sin(aHow.w * 40.0), c = cos(aHow.w * 40.0); p.xy += mat2(c, -s, s, c) * position.xy * aAt.w * 2.0; vD = -p.z; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 uLight, uCold; varying vec2 vC; varying vec4 vH; varying float vD; float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() { float d = length(vC); vec2 p = vC * 2.2 + vH.w * 91.0; float n = 0.6 * n2(p) + 0.3 * n2(p * 2.3) + 0.1 * n2(p * 5.1); float body = smoothstep(1.0, 0.15, d + (n - 0.5) * 0.9); float near = smoothstep(0.6, 4.0, vD); float a = body * vH.x * near; float hot = vH.y * smoothstep(0.75, 0.05, d + (n - 0.5) * 0.7) * near; vec3 fire = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.72, 0.3), clamp(hot, 0.0, 1.0)) * hot * 5.0; fire = mix(fire, uCold * hot * 4.0, vH.z); gl_FragColor = vec4(uLight * a * (0.5 + 0.8 * n) + fire, a * 0.85); }`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  const live = { n: 0 };
  return {
    mesh,
    u,
    begin() {
      live.n = 0;
    },
    add(
      x: number,
      y: number,
      z: number,
      r: number,
      smoke: number,
      fire: number,
      cold: number,
      seed: number,
    ) {
      if (live.n >= MAX || (smoke < 0.01 && fire < 0.01)) return;
      at.setXYZW(live.n, x, y, z, r);
      how.setXYZW(live.n, smoke, fire, cold, seed);
      live.n++;
    },
    end() {
      g.instanceCount = live.n;
      at.needsUpdate = true;
      how.needsUpdate = true;
    },
  };
}
