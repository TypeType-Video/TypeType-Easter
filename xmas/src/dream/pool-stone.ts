import { POOL } from "./pool-size";

export const f = (n: number): string => n.toFixed(3);
export const LIGHT = `uniform float uW,uDry;
 float caustic(vec2 u){ vec2 p=mod(u*6.28318,6.28318)-250.; vec2 i=p; float c=1.; for(int n=0;n<4;n++){ float t=uTime*.5*(1.-3.5/float(n+1)); i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x)); c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005))); } c=1.17-pow(c/4.,1.4); return min(1.6,pow(abs(c),8.)); }
 float windowsLight(vec3 p){ float z=mod(p.z-(${f(POOL.z0 - 8)})+5.,10.)-5.; float s=0.; for(int k=-1;k<=1;k++){ float dz=z+10.*float(k); for(int e=-1;e<=1;e+=2){ vec3 d=vec3(float(e)*${f(POOL.x)}-p.x,-9.-p.y,dz); s+=14./(10.+dot(d,d)); } } return s; }
 float shadeOf(vec3 p,vec3 n){ vec3 a=vec3(${f(POOL.x)}-abs(p.x),p.y-(${f(POOL.y)}),${f(POOL.top)}-p.y); vec3 o=1.-.3*exp(-max(a,0.)*1.2)-.2*exp(-max(a,0.)*.35); float m=min(min(o.x,o.y),o.z); float ao=o.x*o.y*o.z/max(m,.01); vec2 q=vec2(abs(p.x)-7.4,mod(p.z-(${f(POOL.z0 - 21)})+5.,10.)-5.); float in_=step(p.z,${f(POOL.z0 - 14)})*step(${f(POOL.z0 - 106)},p.z); ao*=1.-.42*exp(-max(0.,length(q)-.9)*1.5)*step(.5,n.y)*in_; return clamp((.56+.50*windowsLight(p))*ao,0.,1.15); }
 vec3 wet(vec3 c,vec3 p,vec3 n){ float under=smoothstep(.02,-.25,p.y-uW); vec3 day=mix(vec3(1.06,1.02,.95),vec3(.62,.97,1.06),under); float k=caustic((abs(n.y)>.5?p.xz:abs(n.x)>.5?p.zy:p.xy)*.20)*under; return c*day+vec3(.62,1.,1.)*k*(.26+.38*max(0.,n.y))*exp((p.y-uW)*.03); }`;
export const STONE = `${LIGHT}
 vec3 stone(vec3 p,vec3 n,vec2 uv,float size){ vec2 m=uv+.035*(vec2(vn(uv*2.3),vn(uv*2.3+20.))-.5)*2.; vec2 q=m/size,id=floor(q),e=abs(fract(q)-.5); float v=h21(id+floor(p.y*.01)),v2=h21(id+17.3); float lit=shadeOf(p,n);
   vec3 ink=mix(vec3(.36,.72,.90),vec3(.62,.90,.88),v); if(v2>.86) ink=hsl(v*3.1,.92,.66); else if(v2>.78) ink=vec3(.93,.97,.96);
   float pen=size*.085; vec3 paper=vec3(.975,.97,.945); float w=fwidth(q.x)+fwidth(q.y); float a=wax(uv+id*1.7,mix(.25,1.25,v),pen,.80); a=mix(a,.74,smoothstep(.5,1.6,w)); vec3 c=mix(paper,ink,a*.95);
   float j=smoothstep(.425,.47,max(e.x,e.y)+.05*(vn(uv*7.)-.5)); j*=mix(step(.36,tooth(uv)),.6,smoothstep(.1,.4,w))*(1.-smoothstep(.35,1.2,w)); c=mix(c,vec3(.22,.50,.72),j*.85);
   float bare=smoothstep(.60,.68,fbm(uv*.30+2.)+.08*(vn(uv*6.)-.5)); if(bare>0.){ vec3 rn=n; vec2 g=smoothstep(.40,.5,e)*sign(fract(q)-.5); vec3 tx=abs(n.y)>.5?vec3(1.,0.,0.):abs(n.x)>.5?vec3(0.,0.,1.):vec3(1.,0.,0.),ty=abs(n.y)>.5?vec3(0.,0.,1.):vec3(0.,1.,0.); rn=normalize(n+(tx*g.x+ty*g.y)*.5); vec3 eye=normalize(p-cameraPosition),r=reflect(eye,rn); float sky=smoothstep(.2,.95,abs(r.x))*.5+smoothstep(.3,1.,r.y)*.5; float fr=.05+.6*pow(1.-max(dot(-eye,rn),0.),4.); float grout=smoothstep(.46,.485,max(e.x,e.y)); vec3 real=mix(mix(vec3(.60,.82,.86),vec3(.74,.90,.91),v)*(.92+.08*vn(uv*40.)),vec3(.50,.58,.58),grout)+sky*fr*(1.-grout); c=mix(c,real,bare); }
   float dark=1.-min(1.,lit); c=mix(c,c*vec3(.38,.58,.84),clamp(dark*1.7,0.,1.)*mix(wax(uv+5.,2.3,pen*2.,.82),.62,smoothstep(.5,1.6,w*.5))); c*=mix(1.,lit,.35);
   return wet(c,p,n)+carried(p,n)*c; }`;
export const uvOf = `vec2 tuv=abs(vN.y)>.5?vW.xz:abs(vN.x)>.5?vW.zy:vW.xy;`;
