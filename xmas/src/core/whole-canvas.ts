export function keepWhole(canvas: HTMLCanvasElement, base: number): void {
  const sides = { width: () => innerWidth, height: () => innerHeight };
  for (const side of ["width", "height"] as const) {
    const own = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, side);
    const size = (): number => Number(own?.get?.call(canvas));
    Object.defineProperty(canvas, side, {
      get: size,
      set() {
        const whole = Math.floor(sides[side]() * base);
        if (size() !== whole) own?.set?.call(canvas, whole);
      },
    });
  }
}

export function stretch(canvas: HTMLCanvasElement, base: number, scale: number): void {
  const ratio = (side: number): number => Math.floor(side * base) / Math.floor(side * base * scale);
  canvas.style.transform =
    scale < 1 ? `scale(${ratio(innerWidth)}, ${ratio(innerHeight)})` : "none";
}
