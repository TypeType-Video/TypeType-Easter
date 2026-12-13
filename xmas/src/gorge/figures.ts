import { range } from "../core/range";
import { type Model, type Sheet, SIZE, type Thing } from "./thing";

const WARD: readonly Model[] = ["tray", "bottle", "monitor", "drip", "lamp"];
const CORE: readonly Place[] = [
  [0, 0],
  [0.95, 0],
  [-0.95, 0],
  [0, 0.95],
  [0, -0.95],
];

type Place = readonly [number, number];
type How = Partial<Thing>;

export type Figures = {
  volley(bar: number, step: number, spots: readonly Place[], o?: How, ward?: boolean): void;
  one(bar: number, step: number, o?: How): void;
  half(bar: number, step: number, arm: 0 | 1, o: How): void;
  fan(bar: number, step: number, angle: number, o: How): void;
  blade(bar: number, step: number, angle: number, o: How): void;
  ring(bar: number, step: number, o: How): void;
  core(bar: number, step: number, o: How): void;
};

function along(angle: number, spread: readonly number[]): Place[] {
  return spread.map((k) => [Math.cos(angle) * k, Math.sin(angle) * k]);
}

export function createFigures(sheet: Sheet): Figures {
  const figures: Figures = {
    volley(bar, step, spots, o = {}, ward = false) {
      const line = sheet.line();
      spots.forEach(([x, y], i) => {
        const model = ward ? (WARD[(line + i) % WARD.length] ?? "tray") : (o.model ?? "ball");
        sheet.shoot(bar, step, { r: SIZE[model], line, x, y, dx: x, dy: y, ...o, model });
      });
    },
    one(bar, step, o = {}) {
      figures.volley(bar, step, [[0, 0]], { aimed: true, ...o });
    },
    half(bar, step, arm, o) {
      const m = arm ? 1 : -1;
      const spots: readonly Place[] = [
        [m * 0.4, 0],
        [m * 0.4, 1.5],
        [m * 0.4, -1.5],
        [m * 1.75, 0.75],
        [m * 1.75, -0.75],
        [m * 2.6, 0],
      ];
      figures.volley(bar, step, spots, { arm, ...o }, true);
    },
    fan(bar, step, angle, o) {
      figures.volley(bar, step, along(angle, [0, 2.05, -2.05]), { aimed: true, ...o }, true);
    },
    blade(bar, step, angle, o) {
      figures.volley(bar, step, along(angle, [0, 1.2, -1.2, 2.4, -2.4]), o);
    },
    ring(bar, step, o) {
      const spots = range(0, 8).map(
        (i): Place => [Math.cos(i * 0.7854) * 2.1, Math.sin(i * 0.7854) * 2.1],
      );
      figures.volley(bar, step, spots, o);
    },
    core(bar, step, o) {
      figures.volley(bar, step, CORE, o);
    },
  };
  return figures;
}
