import * as THREE from "three";
import type { Dream } from "./dream";
import { T } from "./feast-ink";
import { G, ramp, toward } from "./glsl";
import { atSea } from "./mode";

const AIRS = {
  dark: [0, 0, 0, 0.012],
  water: [0.09, 0.42, 0.66, 0.032],
  hall: [0.66, 0.84, 0.86, 0.0105],
  paper: [0.93, 0.925, 0.9, 0.0125],
  feast: [0.3, 0.13, 0.2, 0.0052],
  white: [0.945, 0.942, 0.93, 0],
} as const;
type Place = keyof typeof AIRS;

function placeOf({ live }: Dream): Place {
  const m = live.mode;
  if (m === "room" || m === "nursery") return "dark";
  if (atSea(m)) return live.deep ? "water" : m === "sink" ? "dark" : "hall";
  return m === "feast" ? "feast" : m === "end" ? "white" : "paper";
}

export function createAir(d: Dream): (dt: number) => void {
  const now = { c: new THREE.Color(0), d: 0.012 };
  const last: { place: Place | null } = { place: null };
  return (dt) => {
    const m = d.live.mode;
    const place = placeOf(d);
    const [r, g, b, density] = AIRS[place];
    const rate = (last.place === "water") !== (place === "water") ? 1e3 : 1.6;
    last.place = place;
    now.c.r = toward(now.c.r, r, rate, dt);
    now.c.g = toward(now.c.g, g, rate, dt);
    now.c.b = toward(now.c.b, b, rate, dt);
    now.d = toward(now.d, density, rate, dt);
    if (m === "feast") {
      now.c.copy(T.uAirC.value).lerp(T.uPaper.value, ramp(0.25, 0.9, d.feast.state.blank));
      now.d = 0.0052;
    }
    if (m === "nursery" || m === "room") {
      const L = d.nursery.state.L;
      now.c.setRGB(0.8 * L, 0.9 * L, 0.96 * L);
      now.d = 0.012 - 0.006 * L;
    }
    d.fog.color.copy(now.c);
    d.fog.density = now.d;
    G.uFogC.value.copy(now.c);
    G.uFogD.value = now.d;
  };
}
