import * as THREE from "three";

export function createVignette(scene: THREE.Scene): (strength: number, aspect: number) => void {
  const uniforms = { strength: { value: 0 }, aspect: { value: 1 } };
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader:
        "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `
        uniform float strength;
        uniform float aspect;
        varying vec2 vUv;
        void main() {
          vec2 c = (vUv - 0.5) * vec2(aspect, 1.0);
          float edge = smoothstep(0.32, 1.05 - 0.25 * strength, length(c));
          gl_FragColor = vec4(0.0, 0.0, 0.0, edge * strength);
        }`,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 1000;
  scene.add(mesh);
  return (strength, aspect) => {
    uniforms.strength.value = strength;
    uniforms.aspect.value = aspect;
    mesh.visible = strength > 0.004;
  };
}
