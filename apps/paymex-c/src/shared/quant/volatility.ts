import { gaussian, rng } from "./random";
import { REGIME_MODEL } from "./scenarios";
import { YEAR } from "./fx";

export function returnsOf(prices: number[]): number[] {
  return prices.slice(1).map((p, i) => Math.log(p / prices[i]));
}

/** Serie sintética con cambio de régimen, para demostrar sin datos reales. */
export function syntheticSeries(n: number, spot: number, vol: number, seed: number) {
  const u = rng(seed);
  const z = gaussian(u);
  let s = 0;
  let p = spot;
  const prices = [spot];
  const states = [0];
  for (let i = 1; i < n; i++) {
    let c = 0;
    const x = u();
    const row = REGIME_MODEL.transition[s];
    for (let j = 0; j < 3; j++) {
      c += row[j];
      if (x < c) {
        s = j;
        break;
      }
    }
    p *= Math.exp(((vol * REGIME_MODEL.volMult[s]) / Math.sqrt(YEAR)) * z());
    prices.push(p);
    states.push(s);
  }
  return { prices, states };
}

/**
 * Filtro hacia adelante de un HMM gaussiano de tres estados.
 * Cada probabilidad usa solo rendimientos hasta esa fecha: no mira el futuro.
 */
export function filterRegimes(returns: number[], baseVol: number): number[][] {
  const sd = REGIME_MODEL.volMult.map((m) => (baseVol * m) / Math.sqrt(YEAR));
  let p = [0.7, 0.25, 0.05];
  return returns.map((r) => {
    const prior = [0, 1, 2].map((j) => p.reduce((a, pi, i) => a + pi * REGIME_MODEL.transition[i][j], 0));
    const post = prior.map((q, j) => q * (Math.exp(-0.5 * (r / sd[j]) ** 2) / sd[j]));
    const z = post.reduce((a, b) => a + b, 0);
    p = z > 0 ? post.map((v) => v / z) : prior;
    return p;
  });
}

/** Varianzas pronosticadas a un día. El índice t usa solo datos hasta t-1. */
export function ewmaVariance(r: number[], lambda = 0.94): number[] {
  const out: number[] = [];
  let v = r.slice(0, 20).reduce((a, x) => a + x * x, 0) / Math.min(20, r.length);
  for (const x of r) {
    out.push(v);
    v = lambda * v + (1 - lambda) * x * x;
  }
  return out;
}

export interface Garch {
  omega: number;
  alpha: number;
  beta: number;
}

export function garchVariance(r: number[], g: Garch, v0: number): number[] {
  const out: number[] = [];
  let v = v0;
  for (const x of r) {
    out.push(v);
    v = g.omega + g.alpha * x * x + g.beta * v;
  }
  return out;
}

/** GARCH(1,1) por máxima verosimilitud en malla, con varianza objetivo. */
export function fitGarch(train: number[]): Garch {
  const lr = train.reduce((a, x) => a + x * x, 0) / train.length;
  let best = { omega: lr * 0.05, alpha: 0.05, beta: 0.9 };
  let bestL = -Infinity;
  for (let a = 0.02; a <= 0.3; a += 0.02)
    for (let b = 0.5; a + b < 0.995; b += 0.02) {
      const g = { omega: lr * (1 - a - b), alpha: a, beta: b };
      const v = garchVariance(train, g, lr);
      let l = 0;
      for (let i = 0; i < train.length; i++) l -= Math.log(v[i]) + (train[i] * train[i]) / v[i];
      if (l > bestL) {
        bestL = l;
        best = g;
      }
    }
  return best;
}

/** Resuelve A·x = b por eliminación gaussiana con pivoteo. */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
    [M[i], M[p]] = [M[p], M[i]];
    for (let k = i + 1; k < n; k++) {
      const f = M[k][i] / M[i][i];
      for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    x[i] = M[i][n];
    for (let j = i + 1; j < n; j++) x[i] -= M[i][j] * x[j];
    x[i] /= M[i][i];
  }
  return x;
}

/** Regresores HAR: varianza de ayer, media semanal (5) y media mensual (22). */
function harRow(r2: number[], t: number): number[] {
  const mean = (n: number) => r2.slice(t - n, t).reduce((a, b) => a + b, 0) / n;
  return [1, r2[t - 1], mean(5), mean(22)];
}

/** HAR con rendimientos diarios al cuadrado como sustituto de varianza realizada. */
export function fitHar(train: number[]): number[] {
  const scale = 1e4;
  const r2 = train.map((x) => x * x * scale);
  const XtX = Array.from({ length: 4 }, () => new Array<number>(4).fill(0));
  const Xty = new Array<number>(4).fill(0);
  for (let t = 22; t < r2.length; t++) {
    const x = harRow(r2, t);
    for (let i = 0; i < 4; i++) {
      Xty[i] += x[i] * r2[t];
      for (let j = 0; j < 4; j++) XtX[i][j] += x[i] * x[j];
    }
  }
  for (let i = 0; i < 4; i++) XtX[i][i] += 1e-6;
  return solve(XtX, Xty);
}

export interface VolScore {
  model: "EWMA" | "GARCH(1,1)" | "HAR";
  /** QLIKE medio fuera de muestra: menor es mejor. */
  qlike: number;
  /** Volatilidad anualizada pronosticada para el siguiente día. */
  next: number;
  forecast: number[];
}

/** Ajusta en el primer tramo y califica en el resto. Nada del tramo de prueba entra al ajuste. */
export function compareVolatility(r: number[], trainShare = 0.6): { split: number; scores: VolScore[] } {
  const split = Math.max(60, Math.floor(r.length * trainShare));
  const train = r.slice(0, split);
  const lr = train.reduce((a, x) => a + x * x, 0) / train.length;
  const g = fitGarch(train);
  const h = fitHar(train);
  const r2 = r.map((x) => x * x * 1e4);
  // Se agrega un día ficticio para obtener también el pronóstico siguiente.
  const ext = [...r, 0];
  const floor = lr * 0.1;
  const har = ext.map((_, t) =>
    t < 22 ? lr : Math.max(floor, harRow(r2, t).reduce((a, x, i) => a + x * h[i], 0) / 1e4),
  );
  const all: [VolScore["model"], number[]][] = [
    ["EWMA", ewmaVariance(ext)],
    ["GARCH(1,1)", garchVariance(ext, g, lr)],
    ["HAR", har],
  ];
  return {
    split,
    scores: all.map(([model, v]) => {
      let q = 0;
      for (let t = split; t < r.length; t++) q += Math.log(v[t]) + (r[t] * r[t]) / v[t];
      return {
        model,
        qlike: q / (r.length - split),
        next: Math.sqrt(v[r.length] * YEAR),
        forecast: v.slice(0, r.length).map((x) => Math.sqrt(x * YEAR)),
      };
    }),
  };
}
