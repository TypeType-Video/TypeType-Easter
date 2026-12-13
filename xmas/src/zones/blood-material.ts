import * as THREE from "three";

export const DEPTH = 0.07;
export const FLOW = 0.45;
const RIPPLE = 0.004;
const CAUSTIC = 6;
const ABSORB_AFTER = 0.05;
const ABSORB = new THREE.Color(0.78, 0.26, 0.22);
const IOR = 1.35;
const F0 = ((IOR - 1) / (IOR + 1)) ** 2;
export const BLOOD_ABSORB = new THREE.Vector3(
  -Math.log(ABSORB.r),
  -Math.log(ABSORB.g),
  -Math.log(ABSORB.b),
).divideScalar(ABSORB_AFTER);

const SURFACE = `
uniform sampler2D uField;
uniform vec2 uTexel;
uniform float uTime;
uniform sampler2D uMirrorMap;
uniform mat4 uMirror;
varying vec2 vStream;
varying float vFloor;
varying float vHalf;
varying float vLong;
varying vec3 vAt;
const vec4 WAVES[5] = vec4[5](
  vec4(5.0, 29.0, 0.0, 0.5),
  vec4(17.0, 23.0, ${FLOW.toFixed(2)}, 0.7),
  vec4(-23.0, 17.0, ${FLOW.toFixed(2)}, 0.6),
  vec4(11.0, 41.0, ${(FLOW * 1.2).toFixed(2)}, 0.45),
  vec4(-37.0, 13.0, ${(FLOW * 0.9).toFixed(2)}, 0.3)
);
float phaseOf(int i, vec2 p) { vec4 w = WAVES[i]; return w.x * p.x + w.y * (p.y + w.z * uTime) + float(i) * 1.7; }
float swell(int i, vec2 p) {
  float k = float(i);
  float slow = sin(1.3 * p.x + (0.7 + 0.2 * k) * p.y - 0.4 * uTime + 2.1 * k) * sin((0.5 + 0.3 * k) * p.x - 1.1 * p.y + 0.3 * uTime + k);
  return WAVES[i].w * (0.8 + 0.8 * slow);
}
vec3 ripple(vec2 p) {
  vec3 h = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    vec4 w = WAVES[i];
    float phase = phaseOf(i, p);
    h += swell(i, p) * vec3(sin(phase), w.x * cos(phase), w.y * cos(phase));
  }
  return h * ${RIPPLE.toFixed(4)};
}
float curvature(vec2 p) {
  float c = 0.0;
  for (int i = 0; i < 5; i++) {
    vec4 w = WAVES[i];
    c -= swell(i, p) * (w.x * w.x + w.y * w.y) * sin(phaseOf(i, p));
  }
  return c * ${RIPPLE.toFixed(4)};
}`;

export function bloodMaterial(
  shared: Readonly<Record<string, THREE.IUniform>>,
  length: number,
): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.1,
    metalness: 0,
    ior: IOR,
    specularIntensity: 1,
    transmission: 1,
    thickness: DEPTH,
    attenuationColor: ABSORB,
    attenuationDistance: ABSORB_AFTER,
    depthWrite: false,
  });
  material.dithering = true;
  material.customProgramCacheKey = () => "blood-stream";
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nattribute vec4 aStream;\nattribute float aFloor;\n${SURFACE}`,
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvStream = aStream.xy;\nvHalf = aStream.z;\nvLong = aStream.w;\nvFloor = aFloor;\ntransformed.y += (texture2D(uField, aStream.xy).r + ripple(vec2(transformed.x, aStream.w)).x) * smoothstep(0.0, 0.03, transformed.y - aFloor);\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${SURFACE}`)
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        float here = texture2D(uField, vStream).r;
        float right = texture2D(uField, vStream + vec2(uTexel.x, 0.0)).r;
        float left = texture2D(uField, vStream - vec2(uTexel.x, 0.0)).r;
        float ahead = texture2D(uField, vStream + vec2(0.0, uTexel.y)).r;
        float behind = texture2D(uField, vStream - vec2(0.0, uTexel.y)).r;
        float slopeS = right - left;
        float slopeV = ahead - behind;
        float cellX = 2.0 * vHalf * uTexel.x;
        float cellZ = ${length.toFixed(3)} * uTexel.y;
        float bend = (right + left - 2.0 * here) / (cellX * cellX) + (ahead + behind - 2.0 * here) / (cellZ * cellZ) + curvature(vec2(vAt.x, vLong));
        float focus = clamp(1.0 / max(0.3, 1.0 + ${CAUSTIC.toFixed(1)} * ${(1 - 1 / IOR).toFixed(4)} * max(0.0, vAt.y - vFloor) * bend), 0.5, 2.5);
        vec3 wave = ripple(vec2(vAt.x, vLong));
        vec2 slope = vec2(slopeS / (2.0 * cellX) + wave.y, -slopeV / (2.0 * cellZ) + wave.z);
        vec3 up = normalize(vec3(-slope.x, 1.0, -slope.y));
        normal = normalize((viewMatrix * vec4(up, 0.0)).xyz);
        float cosIn = abs(dot(normal, normalize(vViewPosition)));`,
      )
      .replace(
        "#include <transmission_fragment>",
        THREE.ShaderChunk.transmission_fragment
          .replace(
            "material.thickness = thickness;",
            `float cosOut = sqrt(1.0 - (1.0 - cosIn * cosIn) / ${(IOR * IOR).toFixed(4)});
            material.thickness = max(0.0, vAt.y - vFloor) / cosOut;`,
          )
          .replace(
            "material.transmissionAlpha = mix(",
            "transmitted.rgb *= focus;\nmaterial.transmissionAlpha = mix(",
          ),
      )
      .replace(
        "#include <opaque_fragment>",
        `vec4 mirrored = uMirror * vec4(vAt, 1.0);
        vec3 seen = texture2D(uMirrorMap, mirrored.xy / mirrored.w + up.xz * 0.08).rgb;
        float fresnel = ${F0.toFixed(4)} + ${(1 - F0).toFixed(4)} * pow(1.0 - cosIn, 5.0);
        outgoingLight = mix(outgoingLight, seen, fresnel);
        #include <opaque_fragment>`,
      );
  };
  return material;
}
