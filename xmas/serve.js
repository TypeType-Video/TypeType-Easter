import { stat } from "node:fs/promises";

const root = process.env.ROOT ?? import.meta.dir;
const port = Number(process.env.PORT ?? 5190);
const YEAR = "public, max-age=31536000, immutable";
const MARKED = /-(?=[a-z]*[0-9])[a-z0-9]{8,}\.[a-z0-9]+$/;
const PACKED = { br: "br", gzip: "gz" };
const types = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  json: "application/json",
  wasm: "application/wasm",
  glb: "model/gltf-binary",
  ttf: "font/ttf",
  jpg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  m4a: "audio/mp4",
  mp3: "audio/mpeg",
  webm: "audio/webm",
  mp4: "video/mp4",
  hdr: "application/octet-stream",
};

async function found(path) {
  const info = await stat(path).catch(() => null);
  return info?.isFile() ? info : null;
}

async function pick(path, accepted) {
  for (const [encoding, ext] of Object.entries(PACKED))
    if (accepted.includes(encoding) && (await found(`${path}.${ext}`)))
      return { file: `${path}.${ext}`, encoding };
  return { file: path, encoding: null };
}

Bun.serve({
  port,
  hostname: "0.0.0.0",
  async fetch(request) {
    const path = decodeURIComponent(new URL(request.url).pathname);
    const name = path.endsWith("/") ? `${path}index.html` : path;
    if (name.includes("..")) return new Response("no", { status: 400 });
    const info = await found(root + name);
    if (!info) return new Response("not found", { status: 404 });
    const tag = `W/"${info.size.toString(36)}-${Math.round(info.mtimeMs).toString(36)}"`;
    const headers = {
      "Content-Type": types[name.split(".").pop()] ?? "application/octet-stream",
      "Cache-Control": MARKED.test(name) ? YEAR : "no-cache",
      ETag: tag,
      Vary: "Accept-Encoding",
    };
    if (request.headers.get("if-none-match") === tag)
      return new Response(null, { status: 304, headers });
    const { file, encoding } = await pick(
      root + name,
      request.headers.get("accept-encoding") ?? "",
    );
    if (encoding) headers["Content-Encoding"] = encoding;
    return new Response(Bun.file(file), { headers });
  },
});
console.log(`http://0.0.0.0:${port}`);
