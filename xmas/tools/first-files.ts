import { readFile } from "node:fs/promises";

const scanner = new Bun.Transpiler({ loader: "js" });

async function reached(folder: string, name: string, seen: Set<string>): Promise<Set<string>> {
  if (seen.has(name)) return seen;
  seen.add(name);
  const code = await readFile(`${folder}/${name}`, "utf8");
  for (const { kind, path } of scanner.scanImports(code))
    if (kind === "import-statement") await reached(folder, path.replace("./", ""), seen);
  return seen;
}

export async function firstFiles(folder: string, entry: string): Promise<string[]> {
  const code = await readFile(`${folder}/${entry}`, "utf8");
  const doors = scanner.scanImports(code).filter(({ kind }) => kind === "dynamic-import");
  const sizes = await Promise.all(
    doors.map(async ({ path }) => {
      const files = await reached(folder, path.replace("./", ""), new Set());
      const holdsRoom = await Promise.all(
        [...files].map(async (name) =>
          (await readFile(`${folder}/${name}`, "utf8")).includes("noel:room"),
        ),
      );
      return holdsRoom.includes(true) ? [...files] : [];
    }),
  );
  return [...new Set(sizes.flat())];
}
