import * as THREE from "three";
import { indices } from "../core/range";
import { giant, inked } from "./feast-ink";
import { MOUTH, ROLL } from "./feast-size";
import { pile } from "./pile";

export function unrollPaper(
  u: { uShut: { value: number }; uBeat: { value: number } },
  group: THREE.Group,
) {
  const roll = new THREE.Mesh(
    new THREE.CylinderGeometry(ROLL.r, ROLL.r, ROLL.back - MOUTH, 72, 1, true),
    inked(
      `float a=atan(vP.x,vP.z); vec2 m=vec2(a*${ROLL.r},vP.y); vec3 n=normalize(vec3(vL.x,-vL.z,0.)); vec2 q=m/vec2(5.28,5.2); vec2 id=floor(q),f=fract(q)-.5; if(mod(id.x+id.y,2.)<.5) f*=-1.; float sa=atan(f.x,f.y),sr=length(f); float star=step(sr,.17+.13*cos(sa*6.)); vec3 ink=mix(vec3(.74,.07,.12),vec3(1.,.95,.86),star); ink=mix(ink,vec3(1.,.95,.86),smoothstep(.06,.03,abs(fract(q.x*.5)-.5))*.0); vec3 c=crayon(ink,m,vec3(vP.x,vP.z*-1.+${ROLL.y},${MOUTH}+6.),n,.33,.3); gl_FragColor=vec4(mix(c,uPaper,gone(vP,.2)),1.);`,
      {},
      {},
    ),
  );
  roll.rotation.x = Math.PI / 2;
  roll.position.set(0, ROLL.y, (ROLL.back + MOUTH) / 2);
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(ROLL.r, 72),
    inked(
      `vec2 p=vP.xy+vec2(0.,${(ROLL.y - 1.62).toFixed(2)}); float k=pow(pow(abs(p.x)/1.49,7.)+pow(abs(p.y)/1.61,7.),1./7.); if(k<1.-uShut) discard; float r=length(vP.xy)/${ROLL.r}; float t=clamp((k-1.+uShut)/(k-1.+uShut+(1.-r)*4.+.001),0.,1.); float a=atan(p.x,p.y); float lay=(k-1.+uShut)*2.1-a/6.28318; lay=mix(lay,(1.-r)*-9.+20.,smoothstep(.62,1.,r)); float id=floor(lay),f=fract(lay); vec3 ink=mod(id,2.)<.5?vec3(1.,.95,.86):vec3(.78,.10,.15); vec3 c=crayon(ink,p,vec3(vP.xy,${MOUTH}),vec3(0.,0.,-1.),h11(id)*.6,.2); c*=.62+.38*smoothstep(0.,.22,f); c=mix(c,vec3(.12,.05,.08),(1.-smoothstep(.02,.07,min(f,1.-f)))*.75*step(.3,tooth(p))); gl_FragColor=vec4(mix(c,uPaper,gone(vP,.2)),1.);`,
      u,
      { side: THREE.DoubleSide },
      "uniform float uShut;",
    ),
  );
  face.position.set(0, ROLL.y, MOUTH + 0.03);
  face.rotation.y = Math.PI;
  const cap = new THREE.Mesh(
    new THREE.CircleGeometry(ROLL.r, 48),
    inked(
      "gl_FragColor=vec4(mix(vec3(.80,.70,.98),vec3(.96,.82,.95),wax(vP.xy,.6,.3,.85)),1.);",
      {},
      { side: THREE.DoubleSide },
    ),
  );
  cap.position.set(0, ROLL.y, ROLL.back);
  const ringT = pile();
  ringT.add(
    new THREE.CylinderGeometry(ROLL.r + 0.45, ROLL.r + 0.45, 5.4, 72, 1, true),
    "#e3b23c",
    [0, ROLL.y, MOUTH + 7],
    [Math.PI / 2, 0, 0],
  );
  for (const d of [-2.7, 2.7])
    ringT.add(new THREE.TorusGeometry(ROLL.r + 0.4, 0.34, 12, 72), "#f3cf63", [
      0,
      ROLL.y,
      MOUTH + 7 + d,
    ]);
  for (const i of indices(0, 22)) {
    const a = (i / 22) * 6.283;
    ringT.ball(i % 2 ? "#d32432" : "#2f9f4a", 0.75, [
      Math.sin(a) * (ROLL.r + 0.5),
      ROLL.y + Math.cos(a) * (ROLL.r + 0.5),
      MOUTH + 7,
    ]);
  }
  group.add(roll, face, cap, giant(ringT, { pen: 0.22 }));
  return cap;
}
export function raiseDome(group: THREE.Group) {
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(215, 48, 32),
    inked(
      `vec3 d=normalize(vP); float a=atan(d.x,-d.z),e=asin(clamp(d.y,-1.,1.)); vec2 m=vec2(a*cos(min(e,1.2)*.8)*9.,e*9.); vec3 ink=mix(vec3(.50,.13,.20),vec3(.17,.09,.28),smoothstep(-.05,.95,e)); vec2 w=vec2(a*10.,e*10.); float motif=smoothstep(.34,.28,abs(length(fract(w*.5)-.5)-.26))*.6+smoothstep(.12,.08,length(fract(w*.5+.5)-.5)); ink=mix(ink,ink*1.5+vec3(.05,.03,.0),motif*.5*smoothstep(1.1,.5,e)); vec3 c=mix(ink*1.35+vec3(.10,.07,.09),ink,wax(m,.55,.16,.84)); c=mix(c,ink*vec3(.45,.40,.70),wax(m+4.,-.8,.22,.5)*.6);
    { vec2 q=vec2(a-1.05,e-.46); float b=max(abs(q.x)-.27,abs(q.y)-.40); vec3 night=mix(vec3(.10,.17,.42),vec3(.25,.38,.70),smoothstep(.4,-.4,q.y)); night=mix(night,night*.7,wax(m,.3,.14,.8)*.6); for(int i=0;i<2;i++){ vec2 s=q*(16.+9.*float(i)); s.y+=uTime*(.5+.2*float(i)); vec2 id=floor(s); vec2 o=vec2(h21(id),h21(id+7.))*.6-.3; night+=vec3(.85,.92,1.)*smoothstep(.17,.06,length(fract(s)-.5-o))*.85; } float bars=min(min(abs(q.x),abs(q.y-.12)),abs(q.y+.14)); night=mix(night,vec3(.95,.86,.70),smoothstep(.018,.012,bars)); c=mix(c,night,smoothstep(.004,-.004,b)); c=mix(c,mix(vec3(.95,.86,.70),vec3(.80,.62,.42),wax(m,1.4,.1,.6)*.5),smoothstep(.042,.034,abs(b-.02))); }
    { vec2 q=vec2(a+.78,e+.12); float H=1.22,t=q.y/H; float tier=fract(t*5.5); float wd=.50*(1.-t)*(.66+.34*(1.-tier))+.02*(vn(vec2(q.y*40.,1.))-.5); float in_=step(0.,t)*step(t,1.)*smoothstep(.006,-.006,abs(q.x)-wd); vec3 g=mix(vec3(.10,.36,.20),vec3(.04,.18,.14),wax(m,1.35,.12,.85)); g=mix(g,vec3(.20,.52,.26),wax(m+3.,.9,.15,.45)*.7); g*=.75+.5*tier; vec2 l=q*vec2(15.,13.); vec2 id=floor(l); vec2 o=vec2(h21(id),h21(id+5.))*.5-.25; float r=length(fract(l)-.5-o); vec3 k=hsl(fract(h21(id+9.)*.9+.02),.95,.62); float tw=.65+.35*sin(uTime*(1.+h21(id)*2.)+h21(id+2.)*6.); c=mix(c,g,in_); c+=k*in_*step(.35,h21(id+1.))*tw*(smoothstep(.16,.08,r)*.9+exp(-r*5.5)*.35); vec2 s=q-vec2(0.,H+.03); float sa=atan(s.x,s.y),sr=length(s); float star=step(sr,.055+.035*cos(sa*5.)); c=mix(c,vec3(1.,.84,.30),star); c+=vec3(1.,.72,.28)*exp(-sr*9.)*.55; }
    c+=vec3(1.,.50,.18)*exp(-max(e+.15,0.)*4.)*.10; gl_FragColor=vec4(mix(c,uPaper,smoothstep(0.,.09,uBlank*1.12-.015-.55*vn(m*.55)-.45*vn(vec2(dot(m,vec2(.83,.56))*1.1,dot(m,vec2(-.56,.83))*13.)))),1.);\n #include <colorspace_fragment>\n return;`,
      {},
      { side: THREE.BackSide, depthWrite: false },
    ),
  );
  dome.renderOrder = -5;
  dome.frustumCulled = false;
  group.add(dome);
  return dome;
}
