import { forwardRate, YEAR, type Market } from "./fx";
import { gaussian, rng } from "./random";

export const REGIMES = ["estable", "volátil", "estrés"] as const;
export type Regime = (typeof REGIMES)[number];

/** Multiplicadores de volatilidad por régimen y transición diaria (supuestos). */
export const REGIME_MODEL = {
  volMult: [0.75, 1.35, 2.4],
  transition: [
    [0.975, 0.022, 0.003],
    [0.05, 0.92, 0.03],
    [0.02, 0.1, 0.88],
  ],
};

export interface ScenarioSpec {
  paths: number;
  seed: number;
  /** Probabilidad de iniciar en cada régimen. */
  start: number[];
  /** Saltos por año y tamaño típico (log). El signo es simétrico. */
  jumpsPerYear: number;
  jumpSize: number;
  /** Multiplica toda la volatilidad: se usa en la optimización robusta. */
  volScale?: number;
  /** Desvío de la media frente al forward, en log anual. */
  drift?: number;
}

export const DEFAULT_SPEC: ScenarioSpec = {
  paths: 4000,
  seed: 20261230,
  start: [0.7, 0.25, 0.05],
  jumpsPerYear: 2,
  jumpSize: 0.025,
};

const pick = (p: number[], x: number) => {
  let c = 0;
  for (let i = 0; i < p.length; i++) {
    c += p[i];
    if (x < c) return i;
  }
  return p.length - 1;
};

/**
 * Tipos de cambio finales simulados con cambio de régimen y saltos.
 * La media se centra en el forward: el modelo no opina sobre la dirección.
 */
export function simulateFinals(m: Market, days: number, spec: ScenarioSpec): number[] {
  const u = rng(spec.seed);
  const z = gaussian(u);
  const scale = spec.volScale ?? 1;
  const pj = spec.jumpsPerYear / YEAR;
  const out: number[] = new Array(spec.paths);
  for (let p = 0; p < spec.paths; p++) {
    let s = pick(spec.start, u());
    let x = 0;
    for (let d = 0; d < days; d++) {
      const v = (m.vol * scale * REGIME_MODEL.volMult[s]) / Math.sqrt(YEAR);
      x += v * z();
      if (u() < pj) x += spec.jumpSize * scale * z();
      s = pick(REGIME_MODEL.transition[s], u());
    }
    out[p] = Math.exp(x);
  }
  const mean = out.reduce((a, b) => a + b, 0) / out.length;
  const target = forwardRate(m, days) * Math.exp(((spec.drift ?? 0) * days) / YEAR);
  return out.map((v) => (v / mean) * target);
}

export function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return NaN;
  const i = Math.min(sorted.length - 1, Math.max(0, q * (sorted.length - 1)));
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
}

/** VaR y CVaR de una muestra de pérdidas (positivo = pérdida). */
export function tail(losses: number[], alpha: number): { var: number; cvar: number } {
  const s = [...losses].sort((a, b) => b - a);
  const n = Math.max(1, Math.round(s.length * (1 - alpha)));
  const t = s.slice(0, n);
  return { var: t[n - 1], cvar: t.reduce((a, b) => a + b, 0) / n };
}
