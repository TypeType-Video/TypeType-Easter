import * as THREE from "three";
import { shaded } from "./glsl";
import type { Pt } from "./ink";
import { pen, tooth } from "./pen";
import { D, GLASS } from "./white-size";

const CANVAS = 640;
const UNIT = 340;
export const SIZE = 0.86;
export const REACH = (SIZE * UNIT) / CANVAS;
export const RED = "#ef4444";
const CORNERS = [
  [-0.42, 0.56],
  [0.6, 0],
  [-0.42, -0.56],
] as const;

function playDrawing(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 640;
  const g = c.getContext("2d");
  if (!g) return c;
  const p = pen(g, 320, 320, 340, 9);
  const shape = [...CORNERS, CORNERS[0]].map(([x, y]): Pt => [x, -y]);
  p.fill(shape, RED, 0.08, 0.6, 0.6);
  p.poly(shape, RED, 0.07);
  tooth(g, 0, 0, 640, 640, 0.4);
  return c;
}

export function stickPlay(
  u: {
    uInk: { value: number };
    uShape: { value: number };
    uGold: { value: number };
    uScreen: { value: THREE.Vector4 };
    uBright: { value: number };
  },
  light: string,
  group: THREE.Group,
) {
  const PLAY = new THREE.Vector3(-GLASS.x, GLASS.y, D - 0.016);
  const ink = document.createElement("canvas");
  const ig = ink.getContext("2d");
  ink.width = 640;
  ink.height = 640;
  const inkTex = new THREE.CanvasTexture(ink);
  inkTex.colorSpace = THREE.SRGBColorSpace;
  inkTex.premultiplyAlpha = true;
  const hint = document.createElement("canvas");
  hint.width = 640;
  hint.height = 640;
  const hg = hint.getContext("2d");
  if (hg) {
    hg.strokeStyle = "#55555b";
    hg.lineWidth = 5;
    hg.lineCap = "round";
    hg.setLineDash([3, 17]);
    hg.beginPath();
    for (const [x, y] of CORNERS) hg.lineTo(320 + x * 340, 320 - y * 340);
    hg.closePath();
    hg.stroke();
  }
  const iu = {
    ...u,
    uMap: { value: inkTex },
    uHint: { value: new THREE.CanvasTexture(hint) },
    uShow: { value: 0 },
    uPlay: { value: 0 },
    uGoneP: { value: 0 },
    uPlayMap: { value: new THREE.CanvasTexture(playDrawing()) },
  };
  iu.uPlayMap.value.colorSpace = THREE.SRGBColorSpace;
  iu.uPlayMap.value.premultiplyAlpha = true;
  iu.uHint.value.premultiplyAlpha = true;
  const play = new THREE.Mesh(
    new THREE.PlaneGeometry(SIZE, SIZE),
    shaded(
      `float tick=floor(uTime*5.); vec2 uv=vUv+(vec2(vn(vUv*7.+tick*3.),vn(vUv*7.+tick*5.+40.))-.5)*.012; vec4 d=texture2D(uMap,uv),h=texture2D(uHint,uv),s=texture2D(uPlayMap,uv); vec2 q=vUv-.5; float r=length(q); float pulse=.55+.45*sin(uTime*2.4);
    vec4 t=h*uShow*(.35+.5*pulse)*(1.-d.a); t=d+t*(1.-d.a); t.rgb*=1.1; vec4 full=s*vec4(vec3(1.35),1.); t=mix(t,full,uPlay); t.rgb+=vec3(1.,.30,.22)*(uPlay*.40+uShow*.10*pulse)*smoothstep(.5,.0,r)*smoothstep(.5,.3,r); gl_FragColor=t*(1.-uGoneP);`,
      iu,
      {
        transparent: true,
        premultipliedAlpha: true,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        depthWrite: false,
        side: THREE.DoubleSide,
      },
      `uniform sampler2D uMap,uHint,uPlayMap; uniform float uShow,uPlay,uGoneP;${light}`,
    ),
  );
  play.position.copy(PLAY);
  play.rotation.y = Math.PI;
  play.renderOrder = 5;
  group.add(play);
  return { iu, PLAY, SIZE, ig, inkTex, play };
}

function edge(from: number, t: number): [number, number] {
  const a = CORNERS[from % 3] ?? CORNERS[0];
  const b = CORNERS[(from + 1) % 3] ?? CORNERS[0];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

export function playPath(t: number): [number, number] | null {
  if (t < 0.42) {
    const k = (t / 0.42) * 3.15;
    return edge(Math.floor(k), k % 1);
  }
  if (t < 0.47) return null;
  const k = ((t - 0.47) / 0.53) * 15;
  const x = -0.38 + (k / 15) * 0.86;
  const high = Math.max(0, ((0.6 - x) / 1.02) * 0.56 - 0.07);
  const swing = Math.abs((k % 2) - 1) * 2 - 1;
  return [x, high * swing];
}
