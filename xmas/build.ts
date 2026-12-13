import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename } from "node:path";
import { bootScript, fillEntry } from "./tools/entry-html";
import { firstFiles } from "./tools/first-files";
import { marked, publishAssets } from "./tools/publish-assets";
import { rapierWasm } from "./tools/rapier-wasm";
import { squeeze } from "./tools/squeeze";

const root = import.meta.dir;

const check = Bun.spawnSync(["bun", `${root}/node_modules/typescript/bin/tsc`, "-p", root], {
  stdout: "inherit",
  stderr: "inherit",
});
if (check.exitCode !== 0) process.exit(1);

const dist = `${root}/dist`;
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(`${root}/licenses`, `${dist}/licenses`, { recursive: true });
const manifest = await publishAssets(`${root}/assets`, `${dist}/assets`);
const worker = await Bun.build({
  entrypoints: [`${root}/src/wake/worker.ts`],
  outdir: dist,
  minify: true,
  target: "browser",
  naming: "wake-[hash].js",
});
const wake = worker.outputs[0];
if (!worker.success || !wake) throw new Error("The wake drawing did not build.");
const rapier = rapierWasm(dist);
const result = await Bun.build({
  entrypoints: [`${root}/src/main.ts`],
  outdir: dist,
  minify: true,
  target: "browser",
  splitting: true,
  define: { ASSETS: JSON.stringify(manifest), WAKE_WORKER: JSON.stringify(basename(wake.path)) },
  naming: { entry: "[name]-[hash].js", chunk: "part-[hash].js" },
  plugins: [rapier],
});
const entry = result.outputs.find((output) => output.kind === "entry-point");
if (!result.success || !entry) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}
const bundle = basename(entry.path);
const css = (await readFile(`${root}/style.css`, "utf8")).replaceAll(
  /\.\/assets\/([\w./-]+)/g,
  (_, path: string) => `./assets/${manifest[path] ?? path}`,
);
const style = marked("style.css", new TextEncoder().encode(css));
await writeFile(`${dist}/${style}`, css);
const first = {
  modulepreload: await firstFiles(dist, bundle),
  fetch: [rapier.file(), `assets/${manifest["human/human.glb"]}`],
};
const html = fillEntry(await readFile(`${root}/index.html`, "utf8"), await bootScript(root))
  .replace("{ modulepreload: [], fetch: [] }", JSON.stringify(first))
  .replace("./style.css", `./${style}`)
  .replace("./src/main.ts", `./${bundle}`);
await writeFile(`${dist}/index.html`, html);
await squeeze(dist);
for (const { path, size } of result.outputs)
  console.log(basename(path), (size / 1024).toFixed(0), "KiB");
