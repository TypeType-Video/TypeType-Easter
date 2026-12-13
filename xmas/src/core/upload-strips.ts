import * as THREE from "three";
import { settleTexture } from "./streamed";

const STRIP = 1 << 19;

export type Strips = {
  busy(): boolean;
  start(texture: THREE.Texture): void;
  next(): number;
};

export function createStrips(renderer: THREE.WebGLRenderer): Strips {
  const source = new THREE.Texture();
  const region = new THREE.Box2();
  const at = new THREE.Vector2();
  const job: { texture: THREE.Texture | null; row: number; rows: number; width: number } = {
    texture: null,
    row: 0,
    rows: 0,
    width: 0,
  };
  const finish = (texture: THREE.Texture): void => {
    texture.mipmapsAutoUpdate = true;
    settleTexture(texture);
    source.image = null;
    job.texture = null;
  };
  return {
    busy: () => job.texture !== null,
    start(texture) {
      const image: unknown = texture.image;
      if (!(image instanceof ImageBitmap)) {
        renderer.initTexture(texture);
        settleTexture(texture);
        return;
      }
      texture.source.dataReady = false;
      texture.mipmapsAutoUpdate = false;
      renderer.initTexture(texture);
      texture.source.dataReady = true;
      source.image = image;
      job.texture = texture;
      job.row = 0;
      job.width = image.width;
      job.rows = Math.max(1, Math.floor(STRIP / (image.width * 4)));
    },
    next() {
      const texture = job.texture;
      const image: unknown = source.image;
      if (!texture || !(image instanceof ImageBitmap)) return 0;
      const end = Math.min(image.height, job.row + job.rows);
      if (end >= image.height) texture.mipmapsAutoUpdate = true;
      region.min.set(0, job.row);
      region.max.set(job.width, end);
      at.set(0, job.row);
      renderer.copyTextureToTexture(source, texture, region, at);
      const sent = (end - job.row) * job.width * 4;
      job.row = end;
      if (end >= image.height) finish(texture);
      return sent;
    },
  };
}
