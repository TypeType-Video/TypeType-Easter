import { ramp } from "./glsl";

export const POUR = { x: -0.5, z: -69, lip: 26, from: -7.5 };
export const FALLS = 1.1;
const WIDEST = 25;
const SLOWING = 1.6;

export const frontAt = (t: number): number =>
  t < FALLS ? 0 : WIDEST * (1 - Math.exp(-(t - FALLS) / SLOWING));
export const rushAt = (t: number): number => (WIDEST - frontAt(t)) / SLOWING;
export const crestAt = (t: number): number =>
  2.3 * ramp(0, 0.3, t - FALLS) * Math.exp(-Math.max(0, t - FALLS) / 1.9);
export const deepAt = (behind: number, t: number): number => {
  if (behind <= 0) return 0;
  const k = behind / 1.5;
  return 0.14 * ramp(0, 0.6, behind) + crestAt(t) * k * Math.exp(1 - k);
};

export const DEEP = `uniform float uFront,uCrest,uAge; float sm2(float a,float b,float v){ float t=clamp((v-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }
 float front(float a){ return uFront*(1.+.07*sin(a*3.+1.)+.05*sin(a*7.+uAge*.6)+.025*sin(a*17.-uAge)); }
 float deep(float d){ float k=max(d,0.)/1.5; return .14*sm2(0.,.6,d)+uCrest*k*exp(1.-k)*(1.+.12*sin(d*2.6-uAge*7.)); }`;
