import * as THREE from "three";
import { seeded } from "../core/random";
import { indices } from "../core/range";
import { lightFir } from "./fir-lights";
import { shaderOf } from "./pick";
import { pile } from "./pile";

const TIERS = [
  [0.139, 0.401, 0.33],
  [0.328, 0.33, 0.295],
  [0.511, 0.26, 0.271],
  [0.688, 0.189, 0.248],
  [0.853, 0.124, 0.212],
] as const;
const TEETH = [13, 12, 11, 9, 7];

export function makeFir(H: number, seed = 3) {
  const group = new THREE.Group();
  const rand = seeded(seed);
  const R = H * TIERS[0][1];
  const u = { uLamp: { value: 0 }, uUnit: { value: 1 / H } };
  const hem = (i: number, a: number): { r: number; y: number } => {
    const t = TIERS[i];
    const n = TEETH[i] ?? 9;
    if (!t) return { r: 0, y: 0 };
    const k = Math.abs((((((a / 6.2832) * n + i * 0.37) % 1) + 1) % 1) - 0.5) * 2;
    return {
      r: t[1] * H * (0.86 + 0.16 * k),
      y: t[0] * H - H * 0.042 * k + H * 0.008 * Math.sin(a * 3 + i),
    };
  };
  const point = (i: number, a: number, f: number, out = 0): THREE.Vector3 => {
    const t = TIERS[i] ?? TIERS[0];
    const h = hem(i, a);
    const top = (t[0] + t[2]) * H;
    const belly = Math.sin(f * Math.PI) * 0.035 * H;
    const r = h.r * (1 - f) + belly + out;
    return new THREE.Vector3(Math.sin(a) * r, h.y + (top - h.y) * f, Math.cos(a) * r);
  };
  const body = pile();
  body.tube("#8d5a35", H * 0.034, H * 0.16, [0, H * 0.075, 0], undefined, H * 0.03, 14);
  const GREENS = ["#2a9444", "#38a84c", "#2f9f4a", "#49b554", "#5cc25c"];
  TIERS.forEach((_, i) => {
    const SEG = (TEETH[i] ?? 9) * 8;
    const ROW = 8;
    const pos: number[] = [];
    const idx: number[] = [];
    for (const j of indices(0, ROW + 1))
      for (const s of indices(0, SEG + 1)) {
        const v = point(i, (s / SEG) * 6.2832, j / ROW);
        pos.push(v.x, v.y, v.z);
      }
    for (const j of indices(0, ROW))
      for (const s of indices(0, SEG)) {
        const a = j * (SEG + 1) + s;
        idx.push(a, a + 1, a + SEG + 1, a + 1, a + SEG + 2, a + SEG + 1);
      }
    const low = pos.length / 3;
    pos.push(0, (TIERS[i]?.[0] ?? 0) * H + H * 0.05, 0);
    for (const s of indices(0, SEG)) idx.push(low, s + 1, s);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.setAttribute(
      "uv",
      new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2),
    );
    g.computeVertexNormals();
    body.add(g, GREENS[i] ?? "#38a84c", [0, 0, 0]);
  });

  const wires: THREE.Vector3[][] = [];
  for (const i of indices(0, 5)) {
    const l: THREE.Vector3[] = [];
    const laps = 10 - i;
    for (const s of indices(0, 96 + 1)) {
      const a = (s / 96) * 6.2832;
      const f = 0.4 - 0.13 * Math.abs(Math.sin(a * laps * 0.5));
      l.push(point(i, a, f, H * 0.012));
    }
    wires.push(l);
    body.add(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), 240, H * 0.0062, 6),
      "#ffc928",
      [0, 0, 0],
    );
  }
  const inks = ["#ef3b34", "#ffb21f", "#2f86e8", "#f2609f", "#8e5bd0", "#ff7a2e", "#f7f3e6"];
  for (const i of indices(0, 5)) {
    const n = 11 - i * 2;
    for (const k of indices(0, n)) {
      const a = ((k + 0.5 + (i % 2) * 0.4) / n) * 6.2832;
      const r = H * (0.023 + rand() * 0.008) * (1 - i * 0.08);
      body.ball(
        inks[(k * 2 + i * 3) % 7] ?? "#ef3b34",
        r,
        point(i, a, 0.1 + (k % 2) * 0.08, r * 0.75).toArray(),
      );
    }
  }
  const look = { pen: H * 0.0135, wob: H * 0.008, line: H * 0.0038, night: 0.6 };
  const drawn = body.drawn(look);
  const fill = drawn.children[0];
  if (fill instanceof THREE.Mesh) {
    const m = shaderOf(fill);
    m.uniforms.uLamp = u.uLamp;
    m.uniforms.uUnit = u.uUnit;
    m.fragmentShader = m.fragmentShader
      .replace("uniform float uPen,uNight;", "uniform float uPen,uNight,uLamp,uUnit;")
      .replace(
        "gl_FragColor=vec4(c,1.);",
        "{ vec3 q=vM*uUnit; float s=vn(q.xy*11.+q.z*7.)*.6+vn(q.zy*9.+q.x*8.+4.)*.4; c*=1.-.30*uLamp; c+=vC*mix(vec3(1.,.66,.26),hsl(fract(vn(q.xz*7.+q.y*5.)*2.6),.85,.60),.38)*uLamp*(.22+1.5*smoothstep(.42,.80,s))*(.55+.45*wax(sheetOf(vM,vO),.9,uPen*1.3,.8)); } gl_FragColor=vec4(c,1.);",
      );
  }
  group.add(drawn);
  const { haloMat, glow } = lightFir(wires, H, u, group);
  return {
    group,
    H,
    R,
    tip: new THREE.Vector3(0, H * 1.02, 0),
    lamp(v: number): void {
      u.uLamp.value = v;
      haloMat.opacity = v * 0.75;
      glow.visible = v > 0.01;
    },
  };
}
