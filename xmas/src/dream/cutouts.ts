import * as THREE from "three";
import { G, HEAD, TAIL } from "./glsl";
import { moreTexture } from "./more";
import { W, WORLD } from "./world";

export function cutouts(list: { at: THREE.Vector3; cell: number; size: number }[]): THREE.Mesh {
  const geo = new THREE.InstancedBufferGeometry();
  const card = new THREE.PlaneGeometry(1, 1, 4, 6).translate(0, 0.5, 0);
  geo.index = card.index;
  for (const n of ["position", "uv"]) geo.setAttribute(n, card.getAttribute(n));
  const spot = new Float32Array(list.length * 4);
  const look = new Float32Array(list.length * 2);
  list.forEach((k, i) => {
    spot.set([k.at.x, k.at.y, k.at.z, k.size], i * 4);
    look.set([k.cell, (i * 0.618) % 1], i * 2);
  });
  geo.setAttribute("aSpot", new THREE.InstancedBufferAttribute(spot, 4));
  geo.setAttribute("aLook", new THREE.InstancedBufferAttribute(look, 2));
  geo.instanceCount = list.length;
  const m = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      alphaToCoverage: true,
      uniforms: { ...G, ...W, uMap: { value: moreTexture() } },
      vertexShader: `attribute vec4 aSpot; attribute vec2 aLook; uniform float uTime,uDayR; uniform vec2 uDayO; varying vec2 vUv,vL; varying vec3 vW,vN; void main(){ vUv=uv; vL=aLook; float joy=smoothstep(0.,8.,uDayR-distance(aSpot.xz,uDayO)); float beat=uTime/.6*3.14159+aLook.y*1.2; float hop=abs(sin(beat))*.16*joy, lean=sin(beat+aLook.y*6.)*.13*joy; vec2 d=normalize(cameraPosition.xz-aSpot.xz); vec2 gap=aSpot.xz-cameraPosition.xz; float near=length(gap); vec2 shy=gap/max(near,.05)*max(0.,2.2-near); vec3 side=vec3(d.y,0.,-d.x); vec2 q=position.xy*aSpot.w; q.x+=q.y*lean; vec3 w=aSpot.xyz+vec3(shy.x,0.,shy.y)+side*q.x+vec3(0.,q.y*(1.-.05*joy*cos(beat*2.))+hop-.07*aSpot.w,0.); vW=w; vN=vec3(d.x,0.,d.y); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `uniform sampler2D uMap; varying vec2 vL; ${HEAD}${WORLD} void main(){ float cell=floor(vL.x+.5); vec2 c=vec2(mod(cell,4.),floor(cell/4.)); vec2 u=clamp(vUv,.01,.99); vec2 at=vec2((c.x+u.x)/4.,1.-(c.y+1.-u.y)/4.); vec4 t=texture2D(uMap,at); float around=textureLod(uMap,at,4.2).a; if(around<.10) discard; float day=dayAt(vW),s=drawnAt(vW,vL.y); t.rgb*=pow(max(t.a,.02),-1.15); t.rgb=min(t.rgb,vec3(t.a)); vec3 paper=vec3(.985,.975,.95)*uTint*uL; vec3 c1=paper*(1.-t.a)+t.rgb*uTint*uL; vec3 night=vec3(.013,.011,.02)+(t.rgb*1.25+rainbow(vW,vL.y)*t.a*.25)*s*step(.2,t.a)*smoothstep(vUv.y-.1,vUv.y+.1,s*1.2); float off=smoothstep(0.,.12,day*1.1-strokes(vW.xy+vW.z,.8,.05)); if(day<.5&&(t.a<.12||s<.02)) discard; gl_FragColor=vec4(mix(night,c1,off)+carried(vW,vN)*.3*t.a,smoothstep(.10,.22,around)); ${TAIL}}`,
    }),
  );
  m.frustumCulled = false;
  return m;
}
export function shades(list: { at: THREE.Vector3; size: number }[]): THREE.InstancedMesh {
  const m = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: { ...G, ...W },
      vertexShader:
        "varying vec3 vW,vN; varying vec2 vUv; void main(){ vUv=uv; vN=vec3(0.,1.,0.); vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
      fragmentShader: `${HEAD}${WORLD} void main(){ vec2 q=(vUv-.5)*2.; float r=length(q)+.25*(vn(vW.xz*5.)-.5); float a=smoothstep(1.,.55,r)*dayAt(vW)*(.25+.75*wax(vW.xz,.8,.05,.75)); gl_FragColor=vec4(vec3(.20,.24,.42)*uL,a*.62);
 #include <colorspace_fragment>
 }`,
    }),
    list.length,
  );
  const M = new THREE.Matrix4();
  list.forEach((k, i) => {
    m.setMatrixAt(
      i,
      M.makeScale(k.size * 0.62, 1, k.size * 0.4).setPosition(
        k.at.x + 0.06,
        k.at.y + 0.012,
        k.at.z,
      ),
    );
  });
  m.frustumCulled = false;
  m.renderOrder = 1;
  return m;
}
