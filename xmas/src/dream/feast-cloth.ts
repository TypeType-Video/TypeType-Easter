import * as THREE from "three";
import { indices } from "../core/range";
import { TABLE } from "./feast-folk-seats";
import { giant, inked } from "./feast-ink";
import { CAKE, CLOTH, GLASSES, MOUTH, type Round, WIDE } from "./feast-size";
import { pile } from "./pile";

export function setChairs(group: THREE.Group) {
  const chairs = pile();
  for (const { side, z } of TABLE) {
    chairs.place(side * 66, -14, z, (-side * Math.PI) / 2);
    for (const d of [-1, 1])
      chairs
        .tube("#8c3b22", 2.6, 72, [d * 20, 36, 0], undefined, 2.2, 14)
        .ball("#8c3b22", 3.4, [d * 20, 74, 0]);
    for (const i of indices(0, 3))
      chairs.box("#a64a2a", [40, 8, 2.4], [0, 30 + i * 17, 0], undefined, 1);
  }
  group.add(giant(chairs, { pen: 1.7, line: 0.3, wob: 1.2 }));
}
export function hemCloth(group: THREE.Group) {
  const cord = pile();
  const hem = WIDE + 0.6;
  for (const side of [-1, 1])
    for (const part of indices(0, 5))
      for (const k of indices(0, 2)) {
        const pts: THREE.Vector3[] = [];
        for (const i of indices(0, 132 + 1)) {
          const z = 70 - part * 33 - i * 0.25;
          const a = z * 1.5 + k * Math.PI;
          pts.push(
            new THREE.Vector3(side * hem + Math.cos(a) * 0.42, 0.85 + Math.sin(a) * 0.42, z),
          );
        }
        cord.add(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.46, 8),
          k ? "#e8b02f" : "#c22433",
          [0, 0, 0],
        );
      }
  for (const k of indices(0, 2)) {
    const pts: THREE.Vector3[] = [];
    for (const i of indices(0, 208 + 1)) {
      const x = -hem + i * 0.25;
      const a = x * 1.5 + k * Math.PI;
      pts.push(new THREE.Vector3(x, 0.85 + Math.sin(a) * 0.42, 69 + Math.cos(a) * 0.42));
    }
    cord.add(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 0.46, 8),
      k ? "#e8b02f" : "#c22433",
      [0, 0, 0],
    );
  }
  group.add(giant(cord, { pen: 0.2, line: 0.07, wob: 0.06 }));
}
export function layCloth(
  rounds: Round[],
  u: { uShut: { value: number }; uBeat: { value: number } },
  group: THREE.Group,
) {
  const discs = {
    value: Array.from({ length: 40 }, (_, i) => {
      const r = rounds[i];
      return r ? new THREE.Vector4(r.x, r.z, r.r, r.h) : new THREE.Vector4(0, 999, 0.1, 0);
    }),
  };
  const hands = { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 999, 1, 0)) };
  const pools = GLASSES.map(
    (g) =>
      `pool(vec2(${(g.x * 0.72).toFixed(2)},${(g.z + 5.5).toFixed(2)}),${(10.5 * g.s).toFixed(2)},vec3(${new THREE.Color(
        g.ink,
      )
        .toArray()
        .map((v) => v.toFixed(3))
        .join(",")}),${g.z.toFixed(1)},m)`,
  ).join("+");
  const sheet = new THREE.PlaneGeometry(WIDE * 2 + 6, 330, 92, 520);
  sheet.rotateX(-Math.PI / 2);
  sheet.translate(0, 0, -99);
  const ground = new THREE.Mesh(
    sheet,
    inked(
      `vec2 m=vP.xz; if(m.y>${MOUTH.toFixed(2)}&&abs(m.x)<6.9) discard; float e=.08,h=cloth(m); vec3 n=normalize(vec3((h-cloth(m+vec2(e,0.)))/e,1.,(h-cloth(m+vec2(0.,e)))/e)); float far=distance(vW,cameraPosition);
    vec3 ink=vec3(1.,.965,.89); ink=mix(ink,vec3(.97,.90,.80),.5*vn(m*.23)); vec3 c=crayon(ink,m,vP,n,.21,.34); c*=.80+.30*smoothstep(-.20,.22,n.x*.8+n.z*.7);
    { vec3 under=stitch(m-vec2(.045,.06),far); c*=1.-.34*step(.001,under.x+under.y+under.z)*(1.-smoothstep(12.,30.,far)); } c=mix(c,c*vec3(.80,.74,.90),wax(m,.5,.34,.72)*.55); c=mix(c,c*vec3(.86,.82,.94),wax(m+7.,-.9,.46,.5)*.5); vec3 st=stitch(m,far); c=mix(c,c*.12+st*(.46+.5*dot(candle(vP,n),vec3(.33))),st.r<0.?0.:clamp(st.x+st.y+st.z,0.,1.)*.92*weave(m,far));
    { float d=length(m-vec2(0.,${CAKE.z.toFixed(1)})); float a=atan(m.x,m.y+${(-CAKE.z).toFixed(1)}); float edge=21.5+.9*abs(sin(a*15.)); float lace=step(d,edge); float hole=max(smoothstep(.20,.28,length(vec2(fract(a/6.28318*60.)-.5,(d-20.4)*.8))),0.)*max(smoothstep(.24,.32,length(vec2(fract(a/6.28318*44.+.5)-.5,(d-18.7)*.7))),0.); vec3 doily=mix(vec3(.93,.88,.95),vec3(1.,.99,.97),wax(m,.4,.2,.9))*(.72+.55*dot(candle(vP,n),vec3(.33))); c=mix(c,mix(c*.72,doily,hole),lace*(1.-.0)); c*=1.-.30*smoothstep(.0,.35,.35-abs(d-edge)); }
    float sh=0.; for(int i=0;i<40;i++){ vec4 q=uDisc[i]; vec2 w=m-q.xy; float d=length(w); sh=max(sh,smoothstep(q.z+min(2.4,.5+q.w*.22),q.z*.92,d)*.85); } { vec2 k=abs(m-vec2(0.,${CAKE.z.toFixed(1)})); float d=length(k); sh=max(sh,smoothstep(19.,15.4,d)*(k.x<2.3&&d<16.?.62:.9)); } for(int i=0;i<6;i++){ vec4 q=uHand[i]; float soft=2.+q.w*.22; sh=max(sh,smoothstep(q.z+soft,q.z*.4,length((m-q.xy)*vec2(.62,1.)))*.8*smoothstep(46.,14.,q.w)); } c=mix(c,c*vec3(.50,.42,.66),sh*(.45+.55*wax(m,.8,.30,.82)));
    vec3 light=(${pools})*(1.-smoothstep(.3,.8,uBlank)); float full=clamp(max(light.r,max(light.g,light.b)),0.,1.); c=c*mix(vec3(1.),light/max(full,.001)*.75+.12,full*.85)+light*.26;
    float g=gone(vP,.4+.3*vn(m*.2)); gl_FragColor=vec4(mix(c,uPaper,g),1.);`,
      { ...u, uDisc: discs, uHand: hands },
      {},
      `uniform vec4 uDisc[40],uHand[6]; uniform float uBeat; ${CLOTH}
    float weave(vec2 m,float far){ return step(.26,tooth(m)); }

    vec3 stitch(vec2 m,float far){ const float S=.46; vec2 cell=floor(m/S),f=fract(m/S)-.5; float cross_=1.-smoothstep(.10,.19,abs(abs(f.x)-abs(f.y))); cross_*=step(max(abs(f.x),abs(f.y)),.46); cross_=mix(cross_,.50,smoothstep(16.,44.,far)); vec3 red=vec3(.78,.06,.10),green=vec3(.07,.42,.20),blue=vec3(.12,.25,.66); float on=0.; vec3 ink=red;
      float ax=abs(cell.x+.5); if(ax>40.&&ax<52.){ float j=cell.y; float z=abs(mod(j,12.)-6.); float b=ax-41.; on=max(step(abs(b-z-2.),1.),max(step(b,.6),step(9.4,b))); ink=mix(red,green,step(abs(b-z-2.),1.)); }
      else if(ax<38.){ vec2 t=vec2(25.,25.),id=floor((cell+vec2(12.5,12.))/t); vec2 q=mod(cell+vec2(12.5,12.),t)-12.; q=floor(q+.5); float a=abs(q.x),b=abs(q.y),hi=max(a,b),lo=min(a,b); float kind=mod(id.x+id.y*2.+6.,3.); if(kind<.5){ on=max(max(step(lo,.1)*step(hi,9.),step(hi-lo,.1)*step(hi,6.)),max(step(abs(hi-5.),.1)*step(lo,2.),step(abs(hi-8.),.1)*step(lo,1.))); ink=red; } else if(kind<1.5){ float y=q.y+8.; float w=floor(mod(y,5.)*.9+y*.28); on=step(a,w)*step(0.,y)*step(y,14.)+step(a,1.)*step(14.,y)*step(y,17.); ink=mix(green,red,step(.83,h21(q+id*7.))); } else { float y=-q.y; float k=a*a*.9+(y-sqrt(a)*1.6)*(y-sqrt(a)*1.6); on=step(k,42.)*step(22.,k)+step(k,9.); ink=red; } if(id.x==0.&&mod(id.y,2.)<.5) on*=1.; }
      float twist=.80+.30*sin((abs(f.x-f.y)<abs(f.x+f.y)?f.x+f.y:f.x-f.y)*46.)*(1.-smoothstep(5.,14.,far)); return ink*on*cross_*1.35*twist; }
    vec3 pool(vec2 o,float r,vec3 k,float gz,vec2 m){ vec2 d=(m-o)/r; d.y*=.72; float l=length(d+.10*vec2(vn(m*.4+uTime*.12),vn(m*.4+9.-uTime*.1))-.05); float ring=pow(1.-abs(vn(m*.42+vec2(uTime*.16,-uTime*.11))*2.-1.),6.)+.6*pow(1.-abs(vn(m*.8-uTime*.13)*2.-1.),8.); float rim=smoothstep(.16,.0,abs(l-.86)); return k*smoothstep(1.,.72,l)*(.20+.55*ring+.45*rim)*(.8+.2*wax(m,.3,.25,.85))*(1.+.12*uBeat); }`,
      `${CLOTH} vec3 moved(vec3 p){ return p+vec3(0.,cloth(p.xz),0.); }`,
    ),
  );
  ground.frustumCulled = false;
  group.add(ground);
  return hands.value;
}
