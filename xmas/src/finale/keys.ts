export type Keys = {
  held(...codes: string[]): boolean;
  tapped(...codes: string[]): boolean;
  frame(): void;
};

export function createKeys(): Keys {
  const down = new Set<string>();
  const fresh = new Set<string>();
  addEventListener("keydown", (event) => {
    if (!event.repeat) fresh.add(event.code);
    down.add(event.code);
  });
  addEventListener("keyup", (event) => down.delete(event.code));
  addEventListener("blur", () => down.clear());
  return {
    held: (...codes) => codes.some((code) => down.has(code)),
    tapped(...codes) {
      const hit = codes.find((code) => fresh.has(code));
      if (hit === undefined) return false;
      fresh.delete(hit);
      return true;
    },
    frame() {
      fresh.clear();
    },
  };
}

export const LEFT = ["KeyA", "ArrowLeft"];
export const RIGHT = ["KeyD", "ArrowRight"];
export const UP = ["KeyW", "ArrowUp"];
export const DOWN = ["KeyS", "ArrowDown"];
