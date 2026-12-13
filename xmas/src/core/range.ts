const INDEX = { all: new Int32Array(1024) };

function reach(count: number): Int32Array {
  if (INDEX.all.length < count) {
    INDEX.all = Int32Array.from({ length: 2 ** Math.ceil(Math.log2(count)) }, (_, k) => k);
  }
  return INDEX.all;
}

INDEX.all.forEach((_, k) => {
  INDEX.all[k] = k;
});

export function indices(from: number, to: number): Int32Array {
  const end = Math.max(from, Math.ceil(to));
  return reach(end).subarray(from, end);
}

export function range(from: number, to: number, step = 1): number[] {
  const count = Math.max(0, Math.ceil((to - from) / step - 1e-9));
  return Array.from({ length: count }, (_, k) => from + k * step);
}

export function rangeTo(from: number, to: number, step = 1): number[] {
  const count = Math.max(0, Math.floor((to - from) / step + 1e-9) + 1);
  return Array.from({ length: count }, (_, k) => from + k * step);
}

export function times(count: number, act: (k: number) => void): void {
  for (const k of indices(0, count)) act(k);
}
