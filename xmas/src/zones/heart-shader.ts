import * as THREE from "three";
import type { FleshShader } from "./flesh";

export const HEART_WALL = 0x8e343a;
export const HEART_DAY = 0.34;
export const VALVE_D = 2.8;

const HEART_GLSL = `
uniform float uHStart;
uniform float uVent;
uniform float uAtr;
uniform vec2 uHOrigin;
float hbase(float d) {
  float atrium = mix(0.9, 1.0, smoothstep(0.0, 0.8, d));
  float annulus = 1.0 - 0.24 * exp(-pow((d - ${VALVE_D.toFixed(2)}) / 0.25, 2.0));
  float ventricle = 1.0 + 0.27 * exp(-pow((d - 4.3) / 1.2, 2.0));
  float outlet = mix(1.0, 0.55, smoothstep(5.8, 7.2, d));
  return atrium * annulus * ventricle * outlet;
}
float hsqueeze(float d) {
  float v = smoothstep(${(VALVE_D + 0.1).toFixed(2)}, 3.4, d) * (1.0 - smoothstep(6.6, 7.2, d));
  float a = smoothstep(0.0, 0.9, d) * (1.0 - smoothstep(2.2, 2.7, d));
  return 1.0 - 0.3 * uVent * v - 0.1 * uAtr * a;
}
float hridge(float d, float a) {
  float trabeculae = pow(abs(sin(a * 6.0 + d * 0.9 + sin(d * 2.3 + a * 3.0))), 4.0) * smoothstep(3.1, 3.6, d) * (1.0 - smoothstep(6.0, 6.6, d));
  float pectinate = pow(abs(sin(a * 11.0 + sin(d * 3.0))), 6.0) * smoothstep(0.6, 1.0, d) * (1.0 - smoothstep(2.0, 2.4, d));
  return 0.09 * trabeculae + 0.035 * pectinate;
}
float hradius(float z, float a) {
  float d = uHStart - z;
  return (hbase(d) - hridge(d, a)) * hsqueeze(d);
}
`;

const tint = new THREE.Color(HEART_WALL);
const wall = [tint.r, tint.g, tint.b].map((value) => value.toFixed(4)).join(", ");

export function heartShader(uniforms: FleshShader["uniforms"], length: number): FleshShader {
  return {
    uniforms,
    ambient: HEART_DAY.toFixed(2),
    vertexHead: `${HEART_GLSL}\nattribute float aAngle;\nvarying float vRidge;\nvarying float vD;`,
    normalBody: `
      float zz = position.z;
      float rr = hradius(zz, aAngle);
      float drz = (hradius(zz - 0.01, aAngle) - hradius(zz + 0.01, aAngle)) / 0.02;
      float dra = (hradius(zz, aAngle + 0.02) - hradius(zz, aAngle - 0.02)) / 0.04;
      vec2 dir = vec2(sin(aAngle), cos(aAngle));
      vec2 side = vec2(cos(aAngle), -sin(aAngle));
      objectNormal = -normalize(vec3(dir - side * dra / max(rr, 0.01), drz));
      vD = uHStart - zz;
      vRidge = hridge(vD, aAngle) / 0.09;`,
    vertexBody: "transformed.xy = uHOrigin + dir * rr;",
    fragmentHead: "varying float vRidge;\nvarying float vD;",
    fragmentBody: `
      material.diffuseColor *= mix(0.4, 1.15, smoothstep(0.05, 0.8, vRidge));
      float ragged = 0.35 * sin(vPoolAt.x * 5.0 + vPoolAt.y * 7.0) + 0.2 * sin(vPoolAt.y * 17.0 - vPoolAt.x * 11.0 + vPoolAt.z * 6.0);
      float bare = 1.0 - smoothstep(0.1, 1.5, vD + ragged) * (1.0 - smoothstep(${(length - 1.5).toFixed(1)}, ${(length - 0.1).toFixed(1)}, vD + ragged));
      material.diffuseColor = mix(material.diffuseColor, vec3(${wall}), bare);
      material.clearcoat *= 1.0 - 0.45 * bare;`,
  };
}
