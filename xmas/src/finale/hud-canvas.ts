export function hudCanvas(): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  const g = canvas.getContext("2d");
  if (!g) throw new Error("no 2d canvas");
  return g;
}
