import { indices } from "../core/range";
import type { Mood } from "./mood";
import type { Screen } from "./pixel";
import { blinkAt, eye, mouth, RAW } from "./stare";

export function paintLittle(
  { paint: p, texture, w, h }: Screen,
  m: Mood,
  yaw: number,
  pitch: number,
): void {
  const cx = w / 2;
  const cy = h / 2;
  const fx = cx + yaw * 2;
  const fy = cy - pitch * 2;
  p.g.clearRect(0, 0, w, h);
  p.ellipse(cx - yaw * 3, cy + pitch * 2, 20, 20, "#15181d");
  p.ellipse(cx - yaw * 3, cy + pitch * 2, 19, 19, "#38465a");
  p.ellipse(cx, cy, 20, 20, "#15181d");
  p.ellipse(cx, cy, 19, 19, "#9db4cf");
  p.ellipse(cx, cy + 1, 17, 17, "#7f97b4");
  p.ellipse(cx + yaw, cy - pitch, 16, 16, "#0b0e14");
  for (const i of indices(0, 6)) {
    const a = (i / 6) * 6.283 + 0.52;
    p.ellipse(
      cx + Math.cos(a) * 18,
      cy + Math.sin(a) * 18,
      1,
      1,
      m.open > 2 ? "#eef6ff" : "#3f7fe0",
    );
  }
  p.ellipse(fx, fy - 5, 11, 10, "#2f3b4b");
  eye(p, fx, fy - 5, { x: m.x, y: m.y }, Math.max(m.squint, blinkAt(m.t + 1.7)), m.open > 3);
  mouth(p, fx, fy - 2, -0.25, Math.min(3, m.open), RAW);
  texture.needsUpdate = true;
}
