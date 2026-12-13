import * as THREE from "three";
import { indices } from "../core/range";
import { G, HEAD, TAIL } from "./glsl";
import { pick } from "./pick";
import { LOWER } from "./pool-size";
import { DOOR_S, LONG, lerp, lineAt, surface } from "./tube-size";

const PAPER = `uniform float uFront,uMelt,uChord,uLead; uniform vec3 uHue;
 vec3 sheet(vec3 w){ float f=fbm(w.xy*1.7+w.zx*1.1); vec3 c=vec3(.972,.966,.945)*(.975+.035*f); c*=.985+.03*vn(vec2(dot(w,vec3(160.,170.,150.)),w.z*140.)); return c; }`;
export function layPaper(
  u: {
    uFront: { value: number };
    uMelt: { value: number };
    uChord: { value: number };
    uLead: { value: number };
    uHue: { value: THREE.Vector3 };
    uDoor: { value: number };
  },
  group: THREE.Group,
): (until: number) => void {
  const SEG = 420;
  const ARC = 72;
  const pos: number[] = [];
  const suv: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  const t = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  for (const i of indices(0, SEG + 1)) {
    const s = (i / SEG) * LONG;
    const live = { len: 0 };
    const row: [number, number, number, number][] = [];
    for (const k of indices(0, ARC + 1)) {
      const th = -Math.PI / 2 + (k / ARC) * Math.PI * 2;
      surface(s, th, p);
      if (k) live.len += p.distanceTo(q);
      q.copy(p);
      row.push([p.x, p.y, p.z, live.len]);
    }
    for (const k of indices(0, ARC + 1)) {
      const r = pick(row, k);
      const th = -Math.PI / 2 + (k / ARC) * Math.PI * 2;
      surface(s, th + 0.02, t).sub(surface(s, th - 0.02, p));
      nrm.set(-t.y, t.x, 0).normalize();
      pos.push(r[0], r[1], r[2]);
      nor.push(nrm.x, nrm.y, nrm.z);
      suv.push(s, r[3], live.len);
      if (i && k) {
        const c = i * (ARC + 1) + k;
        const b = c - ARC - 1;
        idx.push(b - 1, b, c, b - 1, c, c - 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("aS", new THREE.Float32BufferAttribute(suv, 3));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...G, ...u },
    side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aS; varying vec3 vW,vN,vS; varying vec2 vUv; void main(){ vS=aS; vUv=vec2(0); vN=normal; vec3 p=position; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vS; ${HEAD}${PAPER}
    float cloud(vec2 p){ return smoothstep(.50,.58,fbm(p)); }
    void main(){ float s=vS.x, half_=vS.z*.5, y=vS.y>half_?vS.y-vS.z:vS.y, up=abs(y)/half_; vec2 m=vec2(s,y);
      if(vW.x<-1.9 && abs(s-${DOOR_S.toFixed(1)})<.56 && vW.y<${(LOWER.y + 2.2).toFixed(2)}) discard;
      vec3 c=sheet(vW);
      float line=0.; { vec2 g=vec2(s,y)/.4; vec2 e=abs(fract(g+vec2(0.,.5)+.05*vec2(vn(m*2.),vn(m*2.+9.)))-.5); float w=.035; line=max(smoothstep(.5-w-.03,.5-w*.3,e.x),smoothstep(.5-w-.03,.5-w*.3,e.y))*step(.38,tooth(m)); float fade=1.-smoothstep(1.,13.,s+6.*vn(m*.5)); c=mix(c,vec3(.45,.72,.82),line*fade*.75); }
      float run=(uFront-s)*.95+1.6+uLead; float reach=run-abs(y)*.8-2.6*(vn(m*.9)-.5)-1.1*(vn(m*3.1)-.5); float on=smoothstep(0.,1.1,reach);
      float sky=smoothstep(17.,25.,s+2.*vn(m*.8))*(1.-smoothstep(44.,54.,s)); float big=smoothstep(82.,92.,s);
      float hueShift=.10*sin(s*.16-uTime*.10)+.07*vn(m*.35+uTime*.05); float tone=mix(uHue.x,uHue.x+uHue.z,smoothstep(0.,1.,up+.5*vn(m*.4)))+hueShift;
      vec3 inkA=hsl(fract(tone),.74*uHue.y,.70), inkB=hsl(fract(tone+.09),.80*uHue.y,.62), inkC=hsl(fract(tone-.13),.85,.74);
      float wide=mix(.10,.42,big); float h1=wax(m,.5+.25*sin(s*.1),wide,.84), h2=wax(m+5.,-.7,wide*1.25,.66), h3=wax(m*1.1+11.,1.25,wide*.9,.46); vec3 wash=c*mix(vec3(1.),hsl(fract(tone),.75,.80),.55); vec3 a=mix(wash,inkA,h1); a=mix(a,inkB,h2*.75); a=mix(a,inkC,h3*.6);
      vec3 blue=mix(vec3(.83,.93,.99),vec3(.36,.68,.95),wax(m,.2,.13,.88)); blue=mix(blue,vec3(.20,.52,.90),wax(m+4.,-.35,.17,.55)*.6); float cl=cloud(vec2(s*.42-uTime*.02,y*.6)); blue=mix(blue,vec3(.99),cl*(.75+.25*wax(m,.9,.08,.8)));
      vec3 grass=mix(vec3(.80,.93,.62),vec3(.40,.74,.28),wax(m,1.45,.07,.88)); grass=mix(grass,vec3(.18,.56,.26),wax(m+2.,1.75,.10,.55)*.7);
      vec3 world=mix(blue,grass,smoothstep(.60,.66,up+.03*sin(s*3.)+.04*vn(m*3.))); world=mix(world,mix(inkC,a,.6),smoothstep(.22,.34,up)*(1.-smoothstep(.56,.66,up))*.9); a=mix(a,world,sky);
      c=mix(c,a,on*.97);
      float fold=abs(fract(s/5.+.5)-.5)*5.; c*=1.-.10*smoothstep(.05,.0,fold)-.05*smoothstep(.7,.0,fold)*step(.5,fract(s/5.)); float corner=abs(vN.x*vN.y); c*=1.-.20*corner*(1.-smoothstep(46.,56.,s)); c*=1.-.07*smoothstep(.15,1.,up);
      float lead=abs(y-LINE)-.035-.02*vn(vec2(s*7.,1.)); float trail=smoothstep(0.02,-.015,lead)*step(.30,tooth(m)+.12)*smoothstep(43.,46.,s)*(1.-smoothstep(116.,119.,s)); c=mix(c,vec3(.93,.23,.21),trail*.95);
      float lit=mix(1.,.94+.06*sin(uTime*.5),uMelt); gl_FragColor=vec4(c*lit+carried(vW,-vN)*.10,1.); ${TAIL}}`,
  });

  const lineTable: number[] = [];
  for (const i of indices(0, 64 + 1)) {
    const s = (i / 64) * LONG;
    const th = lineAt(s);
    const live = { l: 0 };
    surface(s, -Math.PI / 2, q);
    for (const k of indices(1, 80 + 1)) {
      surface(s, lerp(-Math.PI / 2, th, k / 80), p);
      live.l += p.distanceTo(q);
      q.copy(p);
    }
    lineTable.push(live.l);
  }
  const lineTex = new THREE.DataTexture(
    new Float32Array(lineTable.flatMap((v) => [v, 0, 0, 1])),
    65,
    1,
    THREE.RGBAFormat,
    THREE.FloatType,
  );
  lineTex.minFilter = lineTex.magFilter = THREE.LinearFilter;
  lineTex.needsUpdate = true;
  mat.uniforms.uLine = { value: lineTex };
  mat.fragmentShader = mat.fragmentShader
    .replace("varying vec3 vS;", "varying vec3 vS; uniform sampler2D uLine;")
    .replace("abs(y-LINE)", `lineGap(y,s,vS.z)`)
    .replace(
      "float cloud(",
      `float lineGap(float y,float s,float len){ float l=texture2D(uLine,vec2((s/${LONG.toFixed(1)}*64.+.5)/65.,.5)).r+.13*sin(s*.9)+.05*sin(s*2.3); float d=abs(y-l); return min(d,abs(d-len)); }\n    float cloud(`,
    );
  const tube = new THREE.Mesh(geo, mat);
  tube.frustumCulled = false;
  group.add(tube);
  return (until: number): void => {
    geo.setDrawRange(0, Math.floor((Math.min(LONG, until) / LONG) * SEG) * ARC * 6);
  };
}
