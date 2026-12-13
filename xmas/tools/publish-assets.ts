import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, extname } from "node:path";

export type Manifest = Readonly<Record<string, string>>;

export function marked(path: string, bytes: Uint8Array): string {
  const kind = extname(path);
  const mark = Bun.hash(bytes).toString(36).padStart(13, "0");
  return `${path.slice(0, -kind.length)}-${mark}${kind}`;
}

export async function publishAssets(from: string, to: string): Promise<Manifest> {
  const entries = await readdir(from, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => `${entry.parentPath}/${entry.name}`.slice(from.length + 1))
    .sort();
  const named = await Promise.all(
    files.map(async (path) => {
      const bytes = await readFile(`${from}/${path}`);
      const name = marked(path, bytes);
      await mkdir(dirname(`${to}/${name}`), { recursive: true });
      await writeFile(`${to}/${name}`, bytes);
      return [path, name] as const;
    }),
  );
  return Object.fromEntries(named);
}
