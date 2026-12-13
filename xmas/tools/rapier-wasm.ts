import { readFile, writeFile } from "node:fs/promises";
import type { BunPlugin } from "bun";

const INLINED = /[\w$]+\.toByteArray\("([A-Za-z0-9+/=]{100000,})"\)\.buffer/;

export function rapierWasm(outdir: string): BunPlugin & { readonly file: () => string } {
  const made = { name: "" };
  return {
    name: "rapier-wasm",
    file: () => made.name,
    setup(build) {
      build.onLoad({ filter: /rapier3d-compat\/dist\/rapier\.mjs$/ }, async ({ path }) => {
        const source = await readFile(path, "utf8");
        const base64 = source.match(INLINED)?.[1];
        if (!base64) throw new Error("The physics library no longer inlines its wasm.");
        const bytes = Buffer.from(base64, "base64");
        made.name = `rapier-${Bun.hash(bytes).toString(36)}.wasm`;
        await writeFile(`${outdir}/${made.name}`, bytes);
        return {
          contents: source.replace(INLINED, `new URL("./${made.name}", import.meta.url)`),
          loader: "js",
        };
      });
    },
  };
}
