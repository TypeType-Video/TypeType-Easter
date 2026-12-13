import * as THREE from "three";
import { atlasTexture } from "./decals";
import { G, HEAD } from "./glsl";
import { moreTexture } from "./more";

export type Swimmer = {
  more: boolean;
  cell: number;
  at: [number, number, number];
  size: number;
  rx?: number;
  rz?: number;
  speed?: number;
  sway?: number;
  wide?: number;
};

export function swimmers(
  all: Swimmer[],
  shared: Record<string, THREE.IUniform>,
  floor: number,
): THREE.Group {
  const group = new THREE.Group();
  for (const more of [false, true]) {
    const list = all.filter((s) => s.more === more);
    if (!list.length) continue;
    const geo = new THREE.InstancedBufferGeometry();
    const card = new THREE.PlaneGeometry(1, 1, 14, 4);
    geo.index = card.index;
    for (const n of ["position", "uv"]) geo.setAttribute(n, card.getAttribute(n));
    const spot = new Float32Array(list.length * 4);
    const go = new Float32Array(list.length * 4);
    const look = new Float32Array(list.length * 3);
    list.forEach((s, i) => {
      spot.set([...s.at, s.size], i * 4);
      go.set([s.rx ?? 0, s.rz ?? 0, s.speed ?? 0, s.sway ?? 0], i * 4);
      look.set([s.cell, (i * 0.618) % 1, s.wide ?? 1], i * 3);
    });
    geo.setAttribute("aSpot", new THREE.InstancedBufferAttribute(spot, 4));
    geo.setAttribute("aGo", new THREE.InstancedBufferAttribute(go, 4));
    geo.setAttribute("aLook", new THREE.InstancedBufferAttribute(look, 3));
    geo.instanceCount = list.length;
    const mesh = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        alphaToCoverage: true,
        uniforms: { ...G, ...shared, uMap: { value: more ? moreTexture() : atlasTexture() } },
        vertexShader: `attribute vec4 aSpot,aGo; attribute vec3 aLook; uniform float uTime,uW,uSpin,uSuck; uniform vec4 uVort; varying vec2 vUv; varying vec3 vL; varying vec3 vW,vN; varying float vLay,vLit;
       void main(){ vUv=uv; vL=aLook; float s=aSpot.w,stay=step(abs(aGo.x)+abs(aGo.y),.001),floorY=${floor.toFixed(2)};
        float a=uTime*aGo.z+aLook.y*6.283*(1.-stay); vec3 c=aSpot.xyz; float room=uW-floorY; float lay=0.; vLay=lay;
        float still=1.-lay; c.xz+=vec2(aGo.x*sin(a),aGo.y*cos(a)); c.y+=sin(uTime*.5+aLook.y*9.)*.12*s*(1.-stay)*still; vec2 o=c.xz-uVort.xy; float pull=smoothstep(aLook.y*.5,aLook.y*.5+.5,uSuck); o*=1.-pull; float r2=dot(o,o),an=uSpin*(.18+.95/(1.+r2/34.))*smoothstep(18.,9.,sqrt(r2)); o=mat2(cos(an),sin(an),-sin(an),cos(an))*o; c.xz=uVort.xy+o; c.y=min(c.y+pull*stay*3.,max(floorY+s*.3,uW-uVort.z/(1.+r2/(uVort.w*uVort.w))-s*.42)); c.y-=26.*pull*smoothstep(2.4,.3,sqrt(r2));
        vec2 t=vec2(aGo.x*cos(a),-aGo.y*sin(a))*sign(aGo.z+.0001); t=mix(t,vec2(-o.y,o.x)*.5,smoothstep(.2,1.2,uSpin)*(1.-stay)); float span=max(max(abs(aGo.x),abs(aGo.y)),.001),turn=mix(clamp(length(t)/(span*.4),.12,1.),1.,stay); vec2 dir=stay>.5?vec2(1.,0.):t/max(length(t),.0001);
        vec2 see=normalize(cameraPosition.xz-c.xz),face=vec2(see.y,-see.x); float flip=stay>.5?1.:(dot(dir,face)<0.?-1.:1.); vec2 side2=normalize(mix(dir*flip,face,stay>.5?1.:.45)); float heading=stay>.5?1.:-flip;
        vec3 side=mix(vec3(side2.x,0.,side2.y),vec3(1.,0.,0.),lay),up=mix(vec3(0.,1.,0.),vec3(0.,0.,-1.),lay); up=normalize(up+vec3(0.,.0001,0.)); vec3 out_=normalize(cross(side,up));
        vec2 q=position.xy*s*vec2(aLook.z*mix(turn,1.,lay),1.); float tail=uv.x*(1.-stay); float beat=sin(uTime*(2.+5./(1.+s))-uv.x*4.+aLook.y*20.); q.x*=heading; q.y+=beat*.035*s*tail*still; vec3 w=c+side*q.x+up*q.y+out_*beat*.10*s*tail*still;
        float hold=uv.y*uv.y*aGo.w*still; w+=side*sin(uTime*.9+c.x+c.z*.7+uv.y*2.)*hold*s*.16; vW=w; vN=out_; vLit=.5+.5*out_.y; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
        fragmentShader: `uniform sampler2D uMap; uniform float uW,uRun; varying vec3 vL; varying float vLay,vLit; ${HEAD}
       vec2 cellAt(vec2 p){ vec2 c=vec2(mod(floor(vL.x+.5),4.),floor((vL.x+.5)/4.)); return vec2((c.x+p.x)/4.,1.-(c.y+1.-p.y)/4.); }
       void main(){ vec2 gx=dFdx(vUv)*.25,gy=dFdy(vUv)*.25; float tick=floor(uTime*4.+vL.y*7.); vec2 p=vUv+(vec2(vn(vUv*6.+tick*3.1),vn(vUv*6.+tick*5.7+40.))-.5)*.010; float gone=uRun*smoothstep(.6,1.,vLay); float streak=vn(vec2(vUv.x*40.+vL.y*90.,2.)); float s=gone*(.15+.75*streak);
        vec4 t=vec4(0.); for(int k=0;k<6;k++){ float f=float(k)/5.; vec2 o=clamp(p+vec2(0.,-s*f),.01,.99); vec4 q=textureGrad(uMap,cellAt(o),gx,gy)*(1.-f*.7*step(.001,gone)); t+=q*(1.-t.a); if(gone<.001) break; }
        float around=textureLod(uMap,cellAt(clamp(p,.01,.99)),4.4).a; float shape=mix(around,t.a,smoothstep(.5,1.,vLay)); if(shape<.10) discard; t.rgb*=pow(max(t.a,.02),-1.15); t.rgb=min(t.rgb,vec3(t.a));
        float under=smoothstep(.1,-.3,vW.y-uW); vec3 sheet=vec3(.985,.975,.95); vec3 c=sheet*(1.-t.a)+t.rgb; c*=mix(vec3(1.02,1.,.96),vec3(.93,1.02,1.03),under)*(.90+.12*vLit); { vec2 cu=mod((abs(vLay)>.5?vW.xz:vW.xy+vW.z*.3)*1.15,6.28318)-250.; vec2 ci=cu; float cc=1.; for(int n=0;n<3;n++){ float ct=uTime*.5*(1.-3.5/float(n+1)); ci=cu+vec2(cos(ct-ci.x)+sin(ct+ci.y),sin(ct-ci.y)+cos(ct+ci.x)); cc+=1./length(vec2(cu.x/(sin(ci.x+ct)/.005),cu.y/(cos(ci.y+ct)/.005))); } cc=1.17-pow(cc/3.,1.4); c+=vec3(.75,1.,.95)*min(1.4,pow(abs(cc),8.))*.26*under; } c+=carried(vW,vN)*.35*c; float near=exp(-pow(distance(vW,cameraPosition)*uFogD*.72,2.)); gl_FragColor=vec4(mix(uFogC,c,near),smoothstep(.10,.2,shape));
 #include <colorspace_fragment>
 }`,
      }),
    );
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group;
}
