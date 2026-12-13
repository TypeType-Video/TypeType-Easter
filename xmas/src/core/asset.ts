declare const ASSETS: Readonly<Record<string, string>>;

export function published(path: string): boolean {
  return path in ASSETS;
}

export function asset(path: string): string {
  return `./assets/${ASSETS[path] ?? path}`;
}
