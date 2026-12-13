import * as THREE from "three";
import { BEAM } from "./deep-glsl";
import { NOISE, PLACE, SCUM } from "./place-glsl";

const IOR = 1.36;

export function undersideMaterial(
  uniforms: Readonly<Record<string, THREE.IUniform>>,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    vertexShader: `${PLACE}
    varying vec2 vCell;
    varying vec3 vAt;
    varying float vWide;
    void main() {
      vec4 shore = shoreAt(position.y);
      vCell = vec2(0.5 + 0.5 * position.x, position.y);
      vWide = shore.y;
      vAt = vec3(shore.x + shore.y * vCell.x, uPool.z + texture2D(uJuice, vCell).r - 0.002, uPool.x - position.y * uPool.y);
      gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
    }`,
    fragmentShader: `${PLACE}
    ${BEAM}
    ${NOISE}
    ${SCUM}
    uniform sampler2D uSkin;
    varying vec2 vCell;
    varying vec3 vAt;
    varying float vWide;
    float swell(vec2 p) {
      float now = uPool.w;
      return 0.06 * soft(p * 1.9 + vec2(now * 0.16, now * 0.05)) + 0.032 * soft(p * 4.3 - vec2(now * 0.2, -now * 0.11)) + 0.008 * soft(p * 11.0 + now * 0.3);
    }
    void main() {
      vec2 cell = clamp(vCell, JUICE_TEXEL, 1.0 - JUICE_TEXEL);
      vec2 tilt = vec2(
        (texture2D(uJuice, cell + vec2(JUICE_TEXEL.x, 0.0)).r - texture2D(uJuice, cell - vec2(JUICE_TEXEL.x, 0.0)).r) / (2.0 * JUICE_TEXEL.x * max(0.12, vWide)),
        -(texture2D(uJuice, cell + vec2(0.0, JUICE_TEXEL.y)).r - texture2D(uJuice, cell - vec2(0.0, JUICE_TEXEL.y)).r) / (2.0 * JUICE_TEXEL.y * uPool.y));
      vec2 p = vAt.xz - texture2D(uJuice, cell).ba;
      float steep = smoothstep(0.35, 1.3, length(tilt));
      float e = 0.012, mid = swell(p);
      tilt += (vec2(swell(p + vec2(e, 0.0)), swell(p + vec2(0.0, e))) - mid) / e;
      vec2 scum = froth(p * 15.0, 0.55 * smoothstep(0.45, 0.75, soft(p * 1.4 + 3.0)), uPool.w);
      vec3 down = normalize(vec3(tilt.x, -1.0, tilt.y));
      vec3 sight = vAt - uEye;
      float far = length(sight), lamp = lampAt(sight, far);
      vec3 ray = sight / far;
      float cosIn = clamp(dot(-ray, down), 0.0, 1.0), sinOut = ${(IOR * IOR).toFixed(4)} * (1.0 - cosIn * cosIn);
      float window = smoothstep(1.0, 0.86, sinOut);
      float mirror = mix(1.0, 0.04 + 0.3 * pow(1.0 - cosIn, 3.0), window);
      vec3 home = reflect(ray, down);
      float glint = pow(max(0.0, dot(home, -ray)), 24.0);
      float lowLit = 0.35 + 0.65 * max(0.0, -home.y);
      vec3 silver = vec3(0.2, 0.145, 0.045) * lowLit * lamp + vec3(0.9, 0.78, 0.45) * glint * lamp * 1.6;
      vec3 out1 = refract(ray, down, ${IOR.toFixed(2)});
      vec4 bowl = bowlAt(vCell.y);
      float rise = bowl.y + bowl.z;
      vec3 hit = vAt + out1 * (max(0.1, rise) / max(0.15, out1.y));
      vec3 skin = texture2D(uSkin, hit.xz * 0.75).rgb;
      vec3 beyond = skin * (lamp / (1.0 + rise * rise) * 0.7 + 0.04);
      float shimmer = smoothstep(0.1, 0.42, length(tilt));
      vec3 seen = mix(beyond, silver * (0.45 + 1.5 * shimmer), mirror);
      seen = mix(seen, vec3(0.11, 0.085, 0.03) * lamp, 0.75 * step(1e-4, scum.x) * (0.4 + 0.6 * scum.y));
      float streak = 0.6 * soft(p * 13.0) + 0.4 * soft(p * 31.0);
      seen *= mix(vec3(1.0), mix(vec3(0.2, 0.13, 0.07), vec3(1.25, 1.1, 0.8), smoothstep(0.3, 0.68, streak)), steep);
      gl_FragColor = vec4(seen, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
}
