import * as THREE from "three";
import { emptyTexture } from "./streamed";

function emptyAttribute(attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): void {
  if (attribute instanceof THREE.InterleavedBufferAttribute)
    attribute.data.array = attribute.data.array.slice(0, 0);
  else attribute.array = attribute.array.slice(0, 0);
}

export function forgetGeometry(geometry: THREE.BufferGeometry): void {
  geometry.dispose();
  for (const attribute of Object.values(geometry.attributes)) emptyAttribute(attribute);
  for (const list of Object.values(geometry.morphAttributes))
    for (const attribute of list) emptyAttribute(attribute);
  if (geometry.index) emptyAttribute(geometry.index);
}

export function forgetTexture(texture: THREE.Texture): void {
  texture.dispose();
  const image: unknown = texture.image;
  if (image instanceof HTMLCanvasElement) {
    image.width = 0;
    image.height = 0;
  }
  if (image instanceof ImageBitmap) image.close();
  emptyTexture(texture);
  texture.image = null;
}

export function sendOnce(g: THREE.BufferGeometry): void {
  if (g.boundingSphere === null) g.computeBoundingSphere();
  for (const a of [...Object.values(g.attributes), g.index])
    if (a instanceof THREE.BufferAttribute)
      a.onUpload(function (this: THREE.BufferAttribute) {
        this.array = new Float32Array(0);
      });
}
