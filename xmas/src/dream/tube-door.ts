import * as THREE from "three";
import { G, NOISE, shaded } from "./glsl";
import { pile } from "./pile";
import { LOWER } from "./pool-size";
import { DOOR_S, section, Z0 } from "./tube-size";
import { makeField } from "./yard";

export function hangYardDoor(group: THREE.Group) {
  const doorX = -section(DOOR_S).a;
  const field = makeField(doorX);
  const hinge = new THREE.Group();
  const leaf = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 2.14, 1.08),
    shaded(
      `vec2 m=vec2(vW.z+vW.x,vW.y); vec2 q=vUv; vec3 c=mix(vec3(.97,.965,.945),vec3(.97,.60,.22),wax(q*vec2(1.08,2.14),1.35,.055,.9)); c=mix(c,vec3(.80,.38,.14),wax(q*vec2(1.08,2.14)+4.,1.7,.08,.5)*.6); vec2 e=min(q,1.-q)*vec2(1.08,2.14); float l=min(e.x,e.y); c=mix(c,vec3(.35,.2,.14),smoothstep(.045,.02,abs(l-.04))*.9); vec2 k=q*vec2(1.08,2.14); for(int i=0;i<2;i++){ vec2 b0=abs(k-vec2(.54,.62+float(i)*.95))-vec2(.30,.33); float b=abs(max(b0.x,b0.y)); c=mix(c,vec3(.45,.25,.15),smoothstep(.03,.012,b+.012*(vn(k*20.)-.5))*.85); } float knob=length(k-vec2(KX,1.04)); c=mix(c,vec3(1.,.82,.14),smoothstep(.06,.045,knob)); gl_FragColor=vec4(c,1.);`.replace(
        "KX",
        "mix(.95,.13,step(0.,vN.x))",
      ),
      {},
      { side: THREE.DoubleSide },
    ),
  );
  leaf.position.set(0, -1.07, 0);
  hinge.add(leaf);
  hinge.position.set(doorX - 0.06, LOWER.y + 2.16, Z0 - DOOR_S);
  group.add(hinge);
  const jamb = pile();
  for (const d of [-1, 1])
    jamb.box("#5c3a22", [0.4, 2.3, 0.1], [0.12, 1.15, d * 0.6], undefined, 0.02);
  jamb
    .box("#5c3a22", [0.4, 0.14, 1.3], [0.12, 2.24, 0], undefined, 0.02)
    .box("#5c3a22", [0.5, 0.1, 1.24], [0.14, 0.02, 0], undefined, 0.02);
  const jambs = jamb.mesh(
    shaded(
      "vec3 c=mix(vec3(.62,.40,.25),vec3(.40,.24,.15),wax(vec2(vW.z+vW.x,vW.y),1.4,.04,.9)); gl_FragColor=vec4(c,1.);",
    ),
  );
  jambs.castShadow = false;
  jambs.position.set(doorX - 0.06, LOWER.y, Z0 - DOOR_S);
  group.add(jambs, field.group);
  return { field, doorX, hinge };
}
export function layPrints(group: THREE.Group) {
  const STEPS = 160;
  const soleGeo = new THREE.PlaneGeometry(0.17, 0.36);
  const soles = new THREE.InstancedMesh(
    soleGeo,
    new THREE.ShaderMaterial({
      uniforms: { ...G },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      side: THREE.DoubleSide,
      vertexShader:
        "varying vec2 vUv; varying vec3 vC; varying vec3 vW; void main(){ vUv=uv; vC=instanceColor; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
      fragmentShader: `varying vec2 vUv; varying vec3 vC; varying vec3 vW; uniform float uTime; ${NOISE} void main(){ vec2 p=(vUv-.5)*vec2(1.,2.1); float a=length((p-vec2(0.,.28))*vec2(1.15,.86))-.42; float b=length((p+vec2(0.,.62))*vec2(1.35,1.1))-.36; float d=min(a,b); float m=smoothstep(.05,-.02,d+.08*(vn(vUv*14.)-.5)); m*=wax(vUv*vec2(.17,.36),.6,.022,.95)*.9+.1; gl_FragColor=vec4(vC,m); if(m<.05) discard;\n#include <colorspace_fragment>\n }`,
    }),
    STEPS,
  );
  soles.count = 0;
  soles.frustumCulled = false;
  soles.renderOrder = 3;
  soles.setColorAt(0, new THREE.Color(1, 1, 1));
  group.add(soles);
  const live = { trod: 0 };
  const m4 = new THREE.Matrix4();
  return { live, STEPS, m4, soles };
}
