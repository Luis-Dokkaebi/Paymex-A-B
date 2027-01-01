import type { Matrix } from "./shield";

export const ROWS = ["No cubrir", "Cubrir la mitad", "Cubrir todo"] as const;
export const COLS = ["Precio ajustado", "Precio alto"] as const;

export type Equilibrium =
  | { type: "puro"; row: number; col: number; margin: number }
  | { type: "mixto"; rows: [number, number]; p: number; q: number };

/** Equilibrios de Nash en estrategias puras. `margin` = cuánto puede cambiar un pago sin que alguien se desvíe. */
export function pureEquilibria(m: Matrix): Extract<Equilibrium, { type: "puro" }>[] {
  const out: Extract<Equilibrium, { type: "puro" }>[] = [];
  m.forEach((r, i) => r.forEach((c, j) => {
    const dRow = Math.min(...m.map((x, k) => (k === i ? Infinity : c[0] - x[j][0])));
    const dCol = Math.min(...r.map((x, k) => (k === j ? Infinity : c[1] - x[1])));
    if (dRow >= 0 && dCol >= 0) out.push({ type: "puro", row: i, col: j, margin: Math.min(dRow, dCol) });
  }));
  return out;
}

/** Equilibrio mixto con dos filas activas: se usa solo cuando no hay equilibrio puro. */
export function mixedEquilibrium(m: Matrix): Extract<Equilibrium, { type: "mixto" }> | null {
  for (let a = 0; a < m.length; a++)
    for (let b = a + 1; b < m.length; b++) {
      const dp = m[a][0][1] - m[a][1][1] - (m[b][0][1] - m[b][1][1]);
      const dq = m[a][0][0] - m[b][0][0] - (m[a][1][0] - m[b][1][0]);
      if (!dp || !dq) continue;
      const p = -(m[b][0][1] - m[b][1][1]) / dp;
      const q = -(m[a][1][0] - m[b][1][0]) / dq;
      if (p <= 0 || p >= 1 || q <= 0 || q >= 1) continue;
      const pay = (r: number) => q * m[r][0][0] + (1 - q) * m[r][1][0];
      if (m.every((_, r) => pay(r) <= pay(a) + 1e-9)) return { type: "mixto", rows: [a, b], p, q };
    }
  return null;
}

export function solve(m: Matrix): Equilibrium[] {
  const pure = pureEquilibria(m);
  if (pure.length) return pure;
  const mix = mixedEquilibrium(m);
  return mix ? [mix] : [];
}
