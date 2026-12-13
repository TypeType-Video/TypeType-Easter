import * as THREE from "three";
import { indices } from "../core/range";
import { G, HEAD, TAIL } from "./glsl";
import { W, WORLD } from "./world";

export function lightFir(
  wires: THREE.Vector3[][],
  H: number,
  u: { uLamp: { value: number }; uUnit: { value: number } },
  group: THREE.Group,
) {
  const spots: THREE.Vector3[] = [];
  wires.forEach((l, i) => {
    const n = 26 - i * 4;
    for (const k of indices(0, n)) {
      const v = l[Math.floor((k / n) * 96)];
      if (v)
        spots.push(
          v
            .clone()
            .multiply(new THREE.Vector3(1.03, 1, 1.03))
            .add(new THREE.Vector3(0, -H * 0.006, 0)),
        );
    }
  });
  const N = spots.length;
  const hues = [0xffb43a, 0xff3d30, 0x3aa0ff, 0xff5ab0, 0x58dc5c];
  const m4 = new THREE.Matrix4();
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const glass = new THREE.ShaderMaterial({
    uniforms: { ...G, ...W, ...u },
    vertexShader:
      "varying vec3 vW,vN,vC; varying vec2 vUv; void main(){ vUv=uv; vC=instanceColor; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }",
    fragmentShader: `${HEAD}${WORLD} varying vec3 vC; uniform float uLamp; void main(){ float f=max(dot(normalize(vN),normalize(cameraPosition-vW)),0.); vec3 day=vC*(.55+.45*wax(vW.xy*3.+vW.z,.6,.02,.85))*uTint*uL; gl_FragColor=vec4(mix(day,mix(vC,vec3(1.),.55*f)*1.35,uLamp)*dayAt(vW)+vC*drawnAt(vW,.2)*.3*(1.-dayAt(vW)),1.); ${TAIL}}`,
  });
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(H * 0.0105, 12, 9), glass, N);
  spots.forEach((v, i) => {
    const c = new THREE.Color(hues[i % 5]);
    bulbs.setMatrixAt(i, m4.makeScale(1, 1.35, 1).setPosition(v));
    bulbs.setColorAt(i, c);
    v.toArray(pos, i * 3);
    c.toArray(col, i * 3);
  });
  group.add(bulbs);
  const halo = new THREE.BufferGeometry();
  halo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  halo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const haloMat = new THREE.PointsMaterial({
    map: HALO,
    size: H * 0.16,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0,
  });
  const glow = new THREE.Points(halo, haloMat);
  glow.renderOrder = 4;
  glow.visible = false;
  group.add(glow);
  return { haloMat, glow };
}
const dot = (): THREE.Texture => {
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  c.width = 64;
  c.height = 64;
  if (g) {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.18, "rgba(255,255,255,.55)");
    r.addColorStop(0.5, "rgba(255,255,255,.12)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(c);
};
export const HALO = dot();
