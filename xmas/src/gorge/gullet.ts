import * as THREE from "three";
import { smoothstep } from "../core/ease";
import { indices, rangeTo } from "../core/range";
import { hash } from "./hash";
import { card, screen } from "./pixel";

export function createGullet() {
  const group = new THREE.Group();
  const burn = { uBurn: { value: 0 }, uTime: { value: 0 } };
  const curve: THREE.Vector2[] = [];
  for (const i of rangeTo(0, 24))
    curve.push(
      new THREE.Vector2(2.75 - 0.9 * (i / 24) ** 1.3 + 0.16 * Math.sin(i * 1.9), -(i / 24) * 17),
    );
  const tube = new THREE.Mesh(
    new THREE.LatheGeometry(curve, 36).rotateX(Math.PI / 2).scale(1, 0.86, 1),
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: burn,
      vertexShader:
        "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader:
        "uniform float uBurn, uTime; varying vec2 vUv; float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } void main() { vec2 cell = vec2(vUv.x * 120.0, vUv.y * 130.0), c = floor(cell), f = fract(cell); float fold = 0.5 + 0.5 * sin(c.y * 0.42 + 1.6 * sin(c.x * 0.157) - uTime * 5.0), v = fold + 0.4 * hash(c) - 0.2, vein = step(0.93, sin(c.x * 0.314 + 2.2 * sin(c.y * 0.12))); vec3 k = v < 0.25 ? vec3(0.045, 0.004, 0.008) : v < 0.55 ? vec3(0.14, 0.014, 0.024) : v < 0.85 ? vec3(0.34, 0.04, 0.055) : vec3(0.62, 0.13, 0.12); k = mix(k, vec3(0.2, 0.01, 0.05), vein * 0.8); float deep = clamp(c.y / 130.0, 0.0, 1.0), gap = step(0.08, f.x) * step(0.08, f.y); gl_FragColor = vec4((k * (0.5 + 3.2 * deep * deep) + vec3(1.1, 0.6, 0.2) * pow(deep, 5.0)) * mix(0.75, 1.0, gap) * uBurn, 1.0); }",
    }),
  );
  const rows = [0, 1, 2].map((n) => {
    const s = screen(72, 64);
    const p = s.paint;
    const count = 15 - n * 2;
    for (const y of indices(0, 64))
      for (const x of indices(0, 72)) {
        const dx = (x - 35.5) / 35;
        const dy = (y - 31.5) / 31;
        const r = Math.hypot(dx, dy);
        if (r > 1) continue;
        const a = (Math.atan2(dy, dx) / 6.2832 + 1 + n * 0.03) * count;
        const i = Math.floor(a);
        const u = Math.abs(a - i - 0.5) * 2;
        const tall = 0.26 + 0.12 * hash(i + n * 20);
        const rim = 0.86 - 0.02 * n;
        if (r > rim) p.px(x, y, r > rim + 0.06 ? "#7a1020" : "#d0465c");
        else if (r > rim - tall * (1 - u * 0.95))
          p.px(
            x,
            y,
            u > 0.72
              ? "#8a6a4c"
              : a - i < 0.35
                ? "#fffaf0"
                : r < rim - tall * 0.6
                  ? "#efe6d2"
                  : "#d8cbb0",
          );
      }
    s.texture.needsUpdate = true;
    const c = card(s, true);
    const m = c.mesh;
    m.scale.setScalar(0.86 - n * 0.06);
    m.position.z = -2.6 - n * 3.6;
    group.add(m);
    return c;
  });
  const fire = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const core = new THREE.Mesh(new THREE.CircleGeometry(1.7, 16), fire);
  core.position.z = -16.6;
  group.add(tube, core);
  return {
    group,
    draw(t: number, D: number): void {
      burn.uTime.value = t;
      burn.uBurn.value = 1.1 + 0.9 * smoothstep(2, -6, D) + 4 * smoothstep(-6, -14, D) ** 3;
      fire.color.setRGB(1.6, 1.35, 0.95).multiplyScalar(1 + 4 * smoothstep(-4, -14, D));
      rows.forEach(({ mesh, tint }, n) => {
        mesh.rotation.z = Math.sin(t * 3 + n * 2) * 0.06;
        tint.setScalar(0.5 + 0.6 * smoothstep(1, -5, D));
      });
    },
  };
}
