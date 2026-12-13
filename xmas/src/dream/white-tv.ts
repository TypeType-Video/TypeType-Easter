import * as THREE from "three";
import { G, HEAD, ramp, TAIL } from "./glsl";
import { type Pile, pile } from "./pile";
import { makeScreen } from "./tv-screen";
import { RED } from "./white-play";
import { D, GLASS, KNOBS, TV } from "./white-size";

const WOOD = "#8d5a35";
const CREAM = "#ffe9c4";
const DARK = "#3b3550";
const EDGE = "#b9262c";
const TOP = TV.low + TV.high;
const FRONT = TV.deep / 2;
const PASS = "varying vec3 vW,vN,vC,vM,vO; varying vec2 vUv; varying float vK;";

function crayon(u: Record<string, THREE.IUniform>, light: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...G, ...u },
    vertexColors: true,
    vertexShader: `attribute float aKey; ${PASS} void main(){ vUv=uv; vC=color; vK=aKey; vM=position; vO=normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${HEAD} varying vec3 vC,vM,vO; varying float vK; ${light}
    void main(){ vec3 n=normalize(vN),a=abs(vO); vec2 m=a.y>max(a.x,a.z)*1.15?vM.xz:a.x>a.z?vM.zy:vM.xy; float side=.72+.28*clamp(dot(n,normalize(vec3(.35,.8,-.6)))*.6+.5,0.,1.);
     vec3 c=mix(vec3(.975,.955,.915),vC,wax(m+vK*17.,.35+vK,.026,.88)*.95); c=mix(c,vC*vC*.62,wax(m+vK*31.,vK-1.2,.034,mix(.62,.30,side))*.55);
     vec3 l=lightAt(vW,n)+.30*min(1.,uBright*1.6+uScreen.w); gl_FragColor=vec4(c*side*l,1.); ${TAIL}}`,
  });
}

function outline(u: Record<string, THREE.IUniform>): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...G, ...u },
    side: THREE.BackSide,
    vertexColors: true,
    vertexShader: `attribute vec3 aOut; uniform float uTime; varying vec3 vC; void main(){ vC=color; float tick=floor(uTime*4.); vec4 w=modelMatrix*vec4(position,1.); float k=sin(position.x*31.+tick*2.1)+sin(position.y*27.+tick*3.7)+sin(position.z*33.+tick); w.xyz+=normalize(mat3(modelMatrix)*aOut)*(.0078+.0016*k); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uBright; uniform vec4 uScreen; varying vec3 vC; void main(){ gl_FragColor=vec4(mix(vC*vC*.35,vec3(.10,.07,.12),.5)*min(1.,uBright*1.6+uScreen.w),1.);\n#include <colorspace_fragment>\n}`,
  });
}

function cabinet(): Pile {
  const p = pile();
  const y = TV.low + TV.high / 2;
  p.box(RED, [TV.wide, TV.high, TV.deep], [0, y, 0], undefined, 0.13);
  p.box(RED, [TV.wide * 0.72, TV.high * 0.74, 0.16], [-0.05, y, -FRONT - 0.02], undefined, 0.07);
  p.box(EDGE, [0.022, TV.high - 0.2, 0.03], [TV.split, y, FRONT], undefined, 0.01);
  p.box(CREAM, [0.43, TV.high - 0.22, 0.05], [0.635, y, FRONT], undefined, 0.02);
  for (const k of [0, 1, 2])
    p.box(DARK, [0.27, 0.022, 0.02], [0.635, 0.795 + k * 0.052, FRONT + 0.022], undefined, 0.008);
  p.box(DARK, [GLASS.w + 0.02, GLASS.h + 0.02, 0.07], [GLASS.x, GLASS.y, FRONT], undefined, 0.03);
  const lip = 0.045;
  for (const d of [-1, 1]) {
    p.box(
      CREAM,
      [lip, GLASS.h + lip, 0.06],
      [GLASS.x + d * (GLASS.w / 2), GLASS.y, FRONT + 0.028],
      undefined,
      0.02,
    );
    p.box(
      CREAM,
      [GLASS.w + lip, lip, 0.06],
      [GLASS.x, GLASS.y + d * (GLASS.h / 2), FRONT + 0.028],
      undefined,
      0.02,
    );
    for (const z of [-0.18, 0.18])
      p.tube(
        WOOD,
        0.024,
        TV.low + 0.04,
        [d * 0.71, TV.low / 2, z * 1.15],
        [z > 0 ? -0.1 : 0.1, 0, d * 0.17],
        0.046,
        16,
      );
    const lean = Math.atan2(0.4, 0.43);
    p.tube(RED, 0.02, 0.587, [d * 0.2, TOP + 0.215, -0.02], [0, 0, -d * lean], 0.013, 14);
    p.ball(RED, 0.034, [d * 0.4, TOP + 0.43, -0.02]);
  }
  p.ball(EDGE, 0.095, [0, TOP - 0.01, -0.02], [1, 0.55, 1]);
  return p;
}

function button(): Pile {
  const p = pile();
  p.tube(RED, 0.112, 0.07, [0, 0, 0.035], [Math.PI / 2, 0, 0], 0.1, 36);
  p.box(CREAM, [0.026, 0.1, 0.02], [0, 0.045, 0.075], undefined, 0.008);
  return p;
}

export function buildTv(
  u: {
    uScreen: { value: THREE.Vector4 };
    uBright: { value: number };
  },
  light: string,
  group: THREE.Group,
) {
  const tv = new THREE.Group();
  const fill = crayon(u, light);
  const edge = outline(u);
  const screen = makeScreen(u, light);
  const knobs = KNOBS.map((y) => {
    const knob = button().paired(fill, edge);
    knob.position.set(0.635, y, FRONT + 0.02);
    return knob;
  });
  screen.mesh.position.set(GLASS.x, GLASS.y, FRONT + 0.04);
  tv.add(cabinet().paired(fill, edge), ...knobs, screen.mesh);
  tv.rotation.y = Math.PI;
  tv.visible = false;
  group.add(tv);
  return {
    screen,
    knobs,
    front: (): number => tv.position.z - (FRONT + 0.09) * tv.scale.z,
    emerge(k: number): void {
      const e = ramp(0, 1, k);
      tv.visible = e > 0.001;
      tv.scale.z = Math.max(0.012, e);
      tv.position.z = D - 0.03 - e * (D - 0.03 - TV.z);
    },
  };
}
