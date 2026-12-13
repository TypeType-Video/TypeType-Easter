import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sendOnce } from "../core/forget";
import { AIR, COMMON, T, WOB } from "./feast-ink";
import { G, HEAD } from "./glsl";
import type { Pile } from "./pile";

const MANY = 9;
const PASS = "varying vec3 vW,vN,vP,vL,vC,vH,vG; varying vec2 vUv; varying float vK;";
const BONE = `${WOB} attribute float aKey,aBone; uniform mat4 uBone[${MANY}]; ${PASS}`;
const JOINED = "varying vec3 vC,vH,vG; varying float vK;";

function inks(bones: THREE.Matrix4[]): [THREE.ShaderMaterial, THREE.ShaderMaterial] {
  const uniforms = {
    ...G,
    ...T,
    uBone: { value: bones },
    uPen: { value: 1.1 },
    uLine: { value: 0.2 },
    uWob: { value: 0.5 },
  };
  const fill = new THREE.ShaderMaterial({
    uniforms,
    vertexColors: true,
    vertexShader: `${BONE} void main(){ vK=aKey; vC=color; vUv=vec2(0.); vP=wob(position,abs(aKey)); vL=normal; mat4 b=uBone[int(aBone+.5)]; vec4 h=b*vec4(vP,1.); vH=h.xyz; vG=normalize(mat3(b)*normal); vec4 w=modelMatrix*h; vW=w.xyz; vN=normalize(mat3(modelMatrix)*vG); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${HEAD}${COMMON} ${JOINED} uniform float uPen; void main(){ float k=abs(vK); vec2 m=side(vP,normalize(vL)); vec3 c=crayon(vC,m,vH,normalize(vG),k,uPen); if(vK<0.) c=vC*(.82+.34*wax(m,.5,uPen,.9)); float g=gone(vH,k); if(g>.995) discard; gl_FragColor=vec4(mix(c,uPaper,g),1.); ${AIR}}`,
  });
  const edge = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    vertexColors: true,
    vertexShader: `${BONE} attribute vec3 aOut; uniform float uLine,uTime; void main(){ vK=abs(aKey); vC=color; vUv=vec2(0.); vP=wob(position,vK); vL=aOut; mat4 b=uBone[int(aBone+.5)]; vec4 h=b*vec4(vP,1.); vH=h.xyz; vG=normalize(mat3(b)*aOut); vN=vG; float tick=floor(uTime*4.+vK*9.); vec4 w=modelMatrix*h; float far=distance(w.xyz,cameraPosition); w.xyz+=normalize(mat3(modelMatrix)*vG)*uLine*(.5+.9*vn(vP.xy*.35+vP.z*.3+tick*1.7))*(.45+far*.022); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${HEAD}${COMMON} ${JOINED} void main(){ if(tooth(vP.xy*.4+vP.zz*.3)<.26) discard; float g=gone(vH,vK); if(g>.6) discard; gl_FragColor=vec4(mix(vC*vC*.22,vec3(.07,.04,.10),.5),1.); ${AIR}}`,
  });
  return [fill, edge];
}

export function puppet(parts: readonly Pile[]): { group: THREE.Group; bones: THREE.Matrix4[] } {
  const bones = Array.from({ length: MANY }, () => new THREE.Matrix4());
  const [fill, edge] = inks(bones);
  const shapes = parts.map((part, i) => {
    const [first] = part.paired(fill, edge).children;
    if (!(first instanceof THREE.Mesh)) throw new Error("a part without a body");
    const shape: THREE.BufferGeometry = first.geometry;
    const many = shape.getAttribute("position").count;
    shape.setAttribute("aBone", new THREE.BufferAttribute(new Float32Array(many).fill(i), 1));
    return shape;
  });
  const whole = mergeGeometries(shapes) ?? new THREE.BufferGeometry();
  whole.computeBoundingSphere();
  sendOnce(whole);
  const group = new THREE.Group();
  for (const ink of [fill, edge]) {
    const mesh = new THREE.Mesh(whole, ink);
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return { group, bones };
}
