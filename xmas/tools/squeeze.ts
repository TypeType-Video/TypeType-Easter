import { readdir, readFile, writeFile } from "node:fs/promises";
import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";

const TEXT = /\.(js|wasm|css|html|json|glb|ttf)$/;
const WORTH = 0.95;

export async function squeeze(folder: string): Promise<void> {
  const files = (await readdir(folder, { recursive: true })).filter((path) => TEXT.test(path));
  await Promise.all(
    files.map(async (path) => {
      const bytes = await readFile(`${folder}/${path}`);
      const packed = {
        br: await promisify(brotliCompress)(bytes, {
          params: { [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY },
        }),
        gz: await promisify(gzip)(bytes, { level: constants.Z_BEST_COMPRESSION }),
      };
      for (const [kind, small] of Object.entries(packed))
        if (small.length < bytes.length * WORTH)
          await writeFile(`${folder}/${path}.${kind}`, small);
    }),
  );
}
