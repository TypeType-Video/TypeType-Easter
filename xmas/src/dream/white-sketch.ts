import * as THREE from "three";
import { shaded } from "./glsl";
import { tvSketch } from "./white-paint";
import { D, SKETCH } from "./white-size";

export function pinSketch(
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
  const su = {
    ...u,
    uGrey: { value: tvSketch(false) },
    uCol: { value: tvSketch(true) },
    uPlaced: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
    uFade: { value: 0 },
  };
  const sketch = new THREE.Mesh(
    new THREE.PlaneGeometry(SKETCH.w, SKETCH.h),
    shaded(
      `
    vec2 uv=vUv+(vec2(vn(vUv*9.+floor(uTime*4.)),vn(vUv*9.+floor(uTime*4.)+30.))-.5)*.0035; vec4 a=texture2D(uGrey,uv),c=texture2D(uCol,uv); float k=0.; vec2 m=vUv*vec2(${SKETCH.w.toFixed(1)},${SKETCH.h.toFixed(1)}); for(int i=0;i<4;i++){ float d=distance(m,uPlaced[i].xy*vec2(${SKETCH.w.toFixed(1)},${SKETCH.h.toFixed(1)})); k=max(k,smoothstep(.0,.16,uPlaced[i].z*1.35-d-.2*(vn(m*14.)-.3))*step(.001,uPlaced[i].z)); }
    vec3 l=lightAt(vW,vN); float pen=smoothstep(0.,.1,uInk*1.3-(1.-vUv.y)-.1*vn(vUv*20.)); vec4 t=mix(a*vec4(l,1.)*pen,c*vec4(l*.6+.62,1.),k); t*=1.-uFade; gl_FragColor=t;`,
      su,
      {
        transparent: true,
        premultipliedAlpha: true,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        depthWrite: false,
      },
      `uniform sampler2D uGrey,uCol; uniform vec3 uPlaced[4]; uniform float uFade;${light}`,
    ),
  );
  sketch.position.set(0, SKETCH.h / 2 + 0.02, D - 0.012);
  sketch.rotation.y = Math.PI;
  sketch.renderOrder = 2;
  group.add(sketch);
  return su;
}
