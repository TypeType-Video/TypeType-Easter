import * as THREE from "three";
import { indices } from "../core/range";
import { G, HEAD, shaded, TAIL } from "./glsl";
import { POOL } from "./pool-size";
import { f, LIGHT } from "./pool-stone";

const WAXES = [
  "#ef4b45",
  "#ffc531",
  "#3f8fe6",
  "#4fb860",
  "#ff8a3c",
  "#b06be0",
  "#ff7fb2",
  "#35c2c9",
];
export const COLS = [...indices(0, 9)]
  .filter((i) => i !== 6)
  .flatMap((i) =>
    [-1, 1].map((e): [number, number, string] => [
      e * 7.4,
      POOL.z0 - 21 - i * 10,
      WAXES[(i * 2 + (e > 0 ? 3 : 0)) % 8] ?? "#ef4b45",
    ]),
  );
export function plantColumns(
  h: number,
  u: {
    uW: { value: number };
    uDry: { value: number };
    uReal: { value: number };
    uFoot: { value: THREE.Vector3 };
    uRipple: { value: number };
    uFade: { value: number };
    uRip: { value: THREE.Texture | null };
    uRipAt: { value: THREE.Vector3 };
    uGrab: { value: THREE.Texture | null };
    uRes: { value: THREE.Vector2 };
    uVort: { value: THREE.Vector4 };
    uSpin: { value: number };
    uSuck: { value: number };
  },
  group: THREE.Group,
) {
  for (const [x, z, ink] of COLS) {
    const k = new THREE.Color(ink);
    const tip = 1.7;
    const tall = h - tip;
    const body = new THREE.CylinderGeometry(0.85, 0.85, tall, 40, 1, true);
    const nib = new THREE.CylinderGeometry(0.16, 0.74, tip, 40, 1, true);
    const mat2 = shaded(
      `float a=atan(vW.x-(uCol.x),vW.z-(uCol.y)),y=vW.y-(${f(POOL.y)}); vec2 m=vec2(a*.85,y); float lit=shadeOf(vW,vN); lit*=.72+.34*clamp(dot(vN,normalize(vec3(-sign(vW.x),.2,.4)))+.4,0.,1.); vec3 ink=uWax; bool bare=y>${f(tall - 0.9)}; float label=smoothstep(.5,.56,y)*smoothstep(${f(tall - 1)},${f(tall - 1.06)},y);
      vec3 c=mix(vec3(.97,.96,.93),ink,wax(m,.4,.07,.9)*.97); c=mix(c,ink*.55,label*smoothstep(.05,.02,min(min(abs(y-1.1+.06*sin(a*5.)),abs(y-1.45+.06*sin(a*5.))),min(abs(y-${f(tall - 1.6)}+.06*sin(a*5.)),abs(y-${f(tall - 1.95)}+.06*sin(a*5.)))))*step(.3,tooth(m))); float oval=length(vec2(sin(a*2.)*.85,(y-6.2)*.42)); c=mix(c,ink*.5,smoothstep(.06,.02,abs(oval-.62))*step(.3,tooth(m))); if(label<.5){ vec3 eye=normalize(vW-cameraPosition); float g=pow(max(dot(reflect(eye,vN),normalize(vec3(-sign(vW.x)*.8,.5,.3))),0.),18.); c=ink*(.86+.16*vn(m*vec2(3.,14.)))+g*.35; }
      float dark=1.-min(1.,lit); c=mix(c,c*vec3(.42,.46,.72),clamp(dark*1.6,0.,1.)*wax(m+3.,-.7,.10,.8)); gl_FragColor=vec4(wet(c*mix(1.,lit,.4),vW,vN)+carried(vW,vN)*c,1.);`,
      { ...u, uCol: { value: new THREE.Vector2(x, z) }, uWax: { value: k } },
      {},
      `uniform vec2 uCol; uniform vec3 uWax;${LIGHT}`,
    );
    const c = new THREE.Mesh(body, mat2);
    const n = new THREE.Mesh(nib, mat2);
    c.position.set(x, POOL.y + tall / 2, z);
    n.position.set(x, POOL.top - tip / 2, z);
    group.add(c, n);
  }

  const scrawl = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(6.4, 6.4).rotateX(Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...G, ...u },
      vertexShader:
        "varying vec3 vW,vN,vC; varying vec2 vUv; void main(){ vUv=uv; vC=instanceColor; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vN=vec3(0.,-1.,0.); gl_Position=projectionMatrix*viewMatrix*w; }",
      fragmentShader: `${HEAD} varying vec3 vC; void main(){ vec2 q=(vUv-.5)*6.4; float a=0.; vec2 w=q+.5*(vec2(vn(q*.8+vW.x),vn(q*.8+9.))-.5); float r=length(w),t=atan(w.y,w.x); float sp=abs(fract(r*1.25-t/6.283+.15*sin(t*3.))-.5); a=smoothstep(.20,.12,sp)*smoothstep(3.1,2.7,r)*smoothstep(.30,.46,tooth(q)); gl_FragColor=vec4(vC,a*.92); ${TAIL}}`,
    }),
    COLS.length,
  );
  const M4 = new THREE.Matrix4();
  COLS.forEach(([x, z, ink], i) => {
    scrawl.setMatrixAt(i, M4.makeRotationY(i * 1.3).setPosition(x, POOL.top - 0.02, z));
    scrawl.setColorAt(i, new THREE.Color(ink));
  });
  scrawl.frustumCulled = false;
  group.add(scrawl);
}
